import { get, type RequestListener, type Server } from 'node:http'
import { EventEmitter } from 'node:events'
import { connect, type AddressInfo, type Socket } from 'node:net'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { closeServer, onceSignal, startServer, trackConnections } from '../src/index.js'

// Everything a test opens is registered here and torn down in afterEach, so no
// listening server or open socket ever leaks into the next test (or trips
// Vitest's open-handle detection).
const servers = new Set<Server>()
const sockets = new Set<Socket>()

afterEach(async () => {
  for (const socket of sockets) socket.destroy()
  sockets.clear()
  for (const server of servers) {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
  servers.clear()
})

/** A no-op request listener; several tests never actually send a request. */
const noopApp: RequestListener = (_req, res) => {
  res.end('ok')
}

/** GET with `agent: false` — no keep-alive, so the socket closes after the
 *  response and `server.close()` can complete promptly. */
function httpGet(url: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = get(url, { agent: false }, (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => {
        body += chunk
      })
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body }))
    })
    req.on('error', reject)
  })
}

/** Poll until `predicate` holds — bridges the gap between a client-side socket
 *  event and the server-side 'connection'/'close' event that trails it. */
async function waitFor(predicate: () => boolean, timeoutMs = 1000): Promise<void> {
  const start = Date.now()
  while (!predicate()) {
    if (Date.now() - start > timeoutMs) throw new Error('waitFor timed out')
    await new Promise((r) => setTimeout(r, 5))
  }
}

/** Open a raw TCP socket to the server and track it for cleanup. */
function openSocket(port: number): Socket {
  const socket = connect(port, '127.0.0.1')
  socket.on('error', () => {}) // a reset on teardown is expected, not a failure
  sockets.add(socket)
  socket.once('close', () => sockets.delete(socket))
  return socket
}

describe('startServer', () => {
  it('resolves once listening, on an OS-assigned ephemeral port', async () => {
    const started = await startServer(noopApp)
    servers.add(started.server)

    expect(started.port).toBeGreaterThan(0)
    expect(started.server.listening).toBe(true)
    // The reported port is the real bound port, not the requested 0.
    const bound = started.server.address() as AddressInfo
    expect(bound.port).toBe(started.port)
  })

  it('builds a url from the concrete bound port and serves requests on it', async () => {
    const started = await startServer((_req, res) => {
      res.statusCode = 200
      res.end('hello')
    })
    servers.add(started.server)

    expect(started.url).toBe(`http://127.0.0.1:${started.port}`)
    const res = await httpGet(started.url)
    expect(res.status).toBe(200)
    expect(res.body).toBe('hello')
  })

  it('two ephemeral servers get distinct ports', async () => {
    const a = await startServer(noopApp)
    const b = await startServer(noopApp)
    servers.add(a.server)
    servers.add(b.server)
    expect(a.port).not.toBe(b.port)
  })
})

describe('closeServer', () => {
  it('resolves after an in-flight request has completed', async () => {
    let serving = false
    let finished = false
    const started = await startServer((_req, res) => {
      serving = true
      setTimeout(() => {
        finished = true
        res.end('done')
      }, 30)
    })
    servers.add(started.server)

    const reqDone = httpGet(started.url)
    await waitFor(() => serving) // request has reached the server and is being handled

    // close() is called mid-request; it must wait for the connection to finish
    // rather than resolving the instant it is called.
    const closed = closeServer(started.server)
    expect(finished).toBe(false)
    await closed
    expect(finished).toBe(true)
    expect(started.server.listening).toBe(false)
    await reqDone
  })

  it('rejects when the server was never listening', async () => {
    const started = await startServer(noopApp)
    await closeServer(started.server) // now stopped
    // A second close on an already-closed server hits ERR_SERVER_NOT_RUNNING.
    await expect(closeServer(started.server)).rejects.toThrow()
  })
})

describe('trackConnections', () => {
  it('count rises when a socket opens and falls when it closes', async () => {
    const started = await startServer(noopApp)
    servers.add(started.server)
    const tracker = trackConnections(started.server)

    expect(tracker.count()).toBe(0)

    const socket = openSocket(started.port)
    await waitFor(() => tracker.count() === 1)
    expect(tracker.count()).toBe(1)

    socket.destroy()
    await waitFor(() => tracker.count() === 0)
    expect(tracker.count()).toBe(0)
  })

  it('counts multiple concurrent connections', async () => {
    const started = await startServer(noopApp)
    servers.add(started.server)
    const tracker = trackConnections(started.server)

    openSocket(started.port)
    openSocket(started.port)
    await waitFor(() => tracker.count() === 2)
    expect(tracker.count()).toBe(2)
  })

  it('destroyAll() closes every tracked socket and drains the count to zero', async () => {
    const started = await startServer(noopApp)
    servers.add(started.server)
    const tracker = trackConnections(started.server)

    openSocket(started.port)
    openSocket(started.port)
    await waitFor(() => tracker.count() === 2)

    tracker.destroyAll()
    await waitFor(() => tracker.count() === 0)
    expect(tracker.count()).toBe(0)
  })
})

describe('onceSignal', () => {
  it('fires the handler exactly once, then stays quiet on repeat signals', () => {
    const emitter = new EventEmitter()
    const handler = vi.fn()

    onceSignal('SIGTERM', handler, emitter)
    emitter.emit('SIGTERM', 'SIGTERM')
    emitter.emit('SIGTERM', 'SIGTERM')

    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('unregister() removes the handler before it fires', () => {
    const emitter = new EventEmitter()
    const handler = vi.fn()

    const unregister = onceSignal('SIGINT', handler, emitter)
    unregister()
    emitter.emit('SIGINT', 'SIGINT')

    expect(handler).not.toHaveBeenCalled()
    // Nothing left listening — no leaked handler on the emitter.
    expect(emitter.listenerCount('SIGINT')).toBe(0)
  })

  it('unregister() after the signal fired is a harmless no-op', () => {
    const emitter = new EventEmitter()
    const handler = vi.fn()

    const unregister = onceSignal('SIGHUP', handler, emitter)
    emitter.emit('SIGHUP', 'SIGHUP')
    expect(() => unregister()).not.toThrow()
    expect(handler).toHaveBeenCalledTimes(1)
  })
})
