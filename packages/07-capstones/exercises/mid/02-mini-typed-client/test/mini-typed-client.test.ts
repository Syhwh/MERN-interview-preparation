import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Server } from 'node:http'
import express from 'express'
import {
  CONTRACT_VIOLATION_STATUS,
  createClient,
  createRepo,
  createServer,
} from '../src/index.js'
import type { ApiClient, CreateNoteInput, Note, Result } from '../src/index.js'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000'

let server: Server
let client: ApiClient

function unwrapOk<T>(result: Result<T>): T {
  if (!result.ok) {
    throw new Error(`expected ok result, got status ${result.status}: ${result.error}`)
  }
  return result.data
}

function unwrapErr<T>(result: Result<T>): Extract<Result<T>, { ok: false }> {
  if (result.ok) throw new Error('expected error result, got ok')
  return result
}

let seq = 0
function freshInput(overrides: Partial<CreateNoteInput> = {}): CreateNoteInput {
  seq += 1
  return { title: `Note ${seq}`, body: `body ${seq}`, ...overrides }
}

async function listen(app: express.Express): Promise<{ server: Server; port: number }> {
  const s = app.listen(0)
  await new Promise<void>((resolve) => s.once('listening', resolve))
  const address = s.address()
  if (address === null || typeof address === 'string') throw new Error('expected a TCP address')
  return { server: s, port: address.port }
}

async function close(s: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    s.close((err) => (err ? reject(err) : resolve()))
    s.closeAllConnections() // drop kept-alive fetch sockets so close() returns
  })
}

beforeAll(async () => {
  const started = await listen(createServer(createRepo()))
  server = started.server
  client = createClient({ baseUrl: `http://127.0.0.1:${started.port}` })
})

afterAll(async () => {
  await close(server)
})

describe('mini typed client — normal cases', () => {
  it('create → get → list → delete round trip', async () => {
    const created = unwrapOk(await client.createNote(freshInput({ title: 'Round trip' })))
    expect(created.id).toMatch(UUID_RE)
    expect(created.title).toBe('Round trip')
    expect(Number.isNaN(Date.parse(created.createdAt))).toBe(false)

    const fetched = unwrapOk(await client.getNote(created.id))
    expect(fetched).toEqual(created)

    const listed = unwrapOk(await client.listNotes())
    expect(listed).toContainEqual(created)

    const deleted = await client.deleteNote(created.id)
    expect(deleted.ok).toBe(true)

    // After deletion the note is gone.
    const afterDelete = unwrapErr(await client.getNote(created.id))
    expect(afterDelete.status).toBe(404)
  })

  it('listNotes returns the created notes as a typed array', async () => {
    const a = unwrapOk(await client.createNote(freshInput()))
    const b = unwrapOk(await client.createNote(freshInput()))
    const listed = unwrapOk(await client.listNotes())
    const ids = listed.map((note) => note.id)
    expect(ids).toContain(a.id)
    expect(ids).toContain(b.id)
  })
})

describe('mini typed client — edge cases', () => {
  it('a validation 400 flows through the Result (never throws) with issues', async () => {
    const failure = unwrapErr(
      await client.createNote({ title: '', body: 'no title' }),
    )
    expect(failure.status).toBe(400)
    expect(failure.error).toBeTruthy()
    const paths = (failure.issues ?? []).map((issue) => issue.path.join('.'))
    expect(paths).toContain('title')
  })

  it('getNote on an unknown id is a typed 404 Result', async () => {
    const failure = unwrapErr(await client.getNote(UNKNOWN_ID))
    expect(failure.status).toBe(404)
    expect(failure.error).toMatch(/not found/i)
  })

  it('deleteNote on an unknown id is a typed 404 Result', async () => {
    const failure = unwrapErr(await client.deleteNote(UNKNOWN_ID))
    expect(failure.status).toBe(404)
  })

  it('detects contract drift: a server missing a field yields status -1', async () => {
    // Stand up a deliberately drifted upstream — a note without `createdAt`.
    const driftApp = express()
    driftApp.get('/notes/:id', (_req, res) => {
      res.json({ id: UNKNOWN_ID, title: 'Drifted', body: 'missing createdAt' })
    })
    const drift = await listen(driftApp)
    const driftClient = createClient({ baseUrl: `http://127.0.0.1:${drift.port}` })

    try {
      const failure = unwrapErr(await driftClient.getNote(UNKNOWN_ID))
      expect(failure.status).toBe(CONTRACT_VIOLATION_STATUS)
      expect(failure.error).toMatch(/contract violation/i)
      expect(failure.error).toContain('createdAt') // says WHAT drifted
    } finally {
      await close(drift.server)
    }
  })
})
