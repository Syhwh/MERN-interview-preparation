import type { RequestListener, Server } from 'node:http'

export interface StartedServer {
  server: Server
  port: number
  url: string
}

export interface ConnectionTracker {
  /** Live connection count: sockets opened but not yet closed. */
  count(): number
  /** Force-close every tracked socket (used to break keep-alive during shutdown). */
  destroyAll(): void
}

/**
 * Wrap `http.createServer(app).listen(port)` in a promise that resolves once
 * the server is accepting connections, as `{ server, port, url }`. Pass
 * `port = 0` (the default) for an OS-assigned ephemeral port and read the real
 * port back from `server.address()`. See README.md for the full contract.
 */
export function startServer(_app: RequestListener, _port = 0): Promise<StartedServer> {
  throw new Error('Not implemented')
}

/**
 * Promisified `server.close()`: resolves once the server has stopped listening
 * and all connections have finished; rejects with the callback error if the
 * server was not listening.
 */
export function closeServer(_server: Server): Promise<void> {
  throw new Error('Not implemented')
}

/**
 * Maintain a live count of open connections on `server` via its
 * `'connection'`/`'close'` events, and expose `destroyAll()` to force them
 * shut. Count up on connect, down on close.
 */
export function trackConnections(_server: Server): ConnectionTracker {
  throw new Error('Not implemented')
}

/**
 * Register a one-shot handler for `signal` and return a function that
 * un-registers it. Defaults to the `process` emitter; accepts a stub
 * EventEmitter so it can be driven in tests without a real OS signal.
 */
export function onceSignal(
  _signal: NodeJS.Signals,
  _handler: (signal: NodeJS.Signals) => void,
  _emitter: NodeJS.EventEmitter = process,
): () => void {
  throw new Error('Not implemented')
}
