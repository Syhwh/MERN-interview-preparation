import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Server } from 'node:http'
import {
  CONTRACT_VIOLATION_STATUS,
  NETWORK_ERROR_STATUS,
  createClient,
  createRepo,
  createServer,
} from '../src/index.js'
import type { ApiClient, CreateUserInput, Result, UpdateUserInput, User } from '../src/index.js'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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

/** Every test creates its own users; unique emails keep the shared repo inert. */
let emailSeq = 0
function freshInput(overrides: Partial<CreateUserInput> = {}): CreateUserInput {
  emailSeq += 1
  return { email: `user.${emailSeq}.${Date.now()}@example.com`, name: `User ${emailSeq}`, ...overrides }
}

async function createFreshUser(overrides: Partial<CreateUserInput> = {}): Promise<User> {
  return unwrapOk(await client.createUser(freshInput(overrides)))
}

beforeAll(async () => {
  const app = createServer(createRepo())
  server = app.listen(0)
  await new Promise<void>((resolve) => server.once('listening', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('expected a TCP address')
  client = createClient({ baseUrl: `http://127.0.0.1:${address.port}` })
})

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()))
    server.closeAllConnections() // drop kept-alive fetch sockets so close() returns
  })
})

describe('typed api client — normal cases', () => {
  it('POST /users creates a user; role defaults to member; id is a server-assigned uuid', async () => {
    const input = freshInput({ name: 'Ada Lovelace' }) // no role on purpose
    const user = unwrapOk(await client.createUser(input))
    expect(user.id).toMatch(UUID_RE)
    expect(user.email).toBe(input.email)
    expect(user.name).toBe('Ada Lovelace')
    expect(user.role).toBe('member')
  })

  it('honors an explicit role on create', async () => {
    const user = await createFreshUser({ role: 'admin' })
    expect(user.role).toBe('admin')
  })

  it('full round trip: create → get → patch → list', async () => {
    const created = await createFreshUser({ name: 'Grace Hopper' })

    const fetched = unwrapOk(await client.getUser(created.id))
    expect(fetched).toEqual(created)

    const patched = unwrapOk(await client.updateUser(created.id, { name: 'Rear Admiral Grace' }))
    expect(patched).toEqual({ ...created, name: 'Rear Admiral Grace' })

    const listed = unwrapOk(await client.listUsers())
    expect(listed).toContainEqual(patched)
    expect(listed).not.toContainEqual(created) // the pre-patch snapshot is gone
  })

  it('listUsers({ role }) builds the query string and filters server-side', async () => {
    const admin = await createFreshUser({ role: 'admin' })
    const member = await createFreshUser({ role: 'member' })

    const admins = unwrapOk(await client.listUsers({ role: 'admin' }))
    expect(admins.every((u) => u.role === 'admin')).toBe(true)
    expect(admins).toContainEqual(admin)
    expect(admins.map((u) => u.id)).not.toContain(member.id)
  })

  it('updateUser applies a partial patch without clobbering other fields', async () => {
    const created = await createFreshUser({ role: 'admin' })
    const patched = unwrapOk(await client.updateUser(created.id, { role: 'member' }))
    expect(patched.role).toBe('member')
    expect(patched.email).toBe(created.email)
    expect(patched.name).toBe(created.name)
  })
})

describe('typed api client — edge cases', () => {
  it('a 400 with zod issues flows through the client Result (never throws)', async () => {
    const failure = unwrapErr(
      await client.createUser({ email: 'not-an-email', name: '' }),
    )
    expect(failure.status).toBe(400)
    expect(failure.error).toBeTruthy()
    const paths = (failure.issues ?? []).map((issue) => issue.path.join('.'))
    expect(paths).toContain('email')
    expect(paths).toContain('name')
  })

  it('getUser on an unknown id is a typed 404 Result', async () => {
    const failure = unwrapErr(await client.getUser('00000000-0000-4000-8000-000000000000'))
    expect(failure.status).toBe(404)
    expect(failure.error).toMatch(/not found/i)
  })

  it('PATCH on an unknown id is a typed 404 Result', async () => {
    const failure = unwrapErr(
      await client.updateUser('00000000-0000-4000-8000-000000000000', { name: 'Nobody' }),
    )
    expect(failure.status).toBe(404)
  })

  it('PATCH with an empty body is a 400 — at-least-one-key lives in the schema, not the types', async () => {
    const created = await createFreshUser()
    // `{}` satisfies UpdateUserInput statically; only the schema can reject it.
    const failure = unwrapErr(await client.updateUser(created.id, {}))
    expect(failure.status).toBe(400)
  })

  it('PATCH with an unknown key is a 400 (strict schema)', async () => {
    const created = await createFreshUser()
    // Simulates an untyped caller (plain JS, or a stale client build).
    const sneaky = { nickname: 'Lovelace' } as unknown as UpdateUserInput
    const failure = unwrapErr(await client.updateUser(created.id, sneaky))
    expect(failure.status).toBe(400)
    // zod reports unrecognized keys in the issue message (path is the object root).
    const messages = (failure.issues ?? []).map((issue) => issue.message)
    expect(messages.join(' ')).toContain('nickname')
  })

  it('name longer than 100 chars is a 400 with the issue path', async () => {
    const failure = unwrapErr(await client.createUser(freshInput({ name: 'x'.repeat(101) })))
    expect(failure.status).toBe(400)
    const paths = (failure.issues ?? []).map((issue) => issue.path.join('.'))
    expect(paths).toContain('name')
  })

  it('detects contract drift: legacy route answers 200 but the client reports -1', async () => {
    const created = await createFreshUser()
    const failure = unwrapErr(await client.getUserLegacy(created.id))
    expect(failure.status).toBe(CONTRACT_VIOLATION_STATUS)
    expect(failure.error).toMatch(/contract violation/i)
    expect(failure.error).toContain('email') // says WHAT drifted
  })

  it('URL-encodes path params: an id containing "/" cannot change routes', async () => {
    const created = await createFreshUser()
    // Unencoded, this URL would hit GET /users/:id/legacy (a 200 with a drifted
    // body → status -1). Encoded, it is a single unknown id → clean 404.
    const failure = unwrapErr(await client.getUser(`${created.id}/legacy`))
    expect(failure.status).toBe(404)
  })

  it('a server that is not listening yields status 0, not a throw', async () => {
    // Grab a real ephemeral port, then free it so nothing is listening there.
    const probe = createServer(createRepo()).listen(0)
    await new Promise<void>((resolve) => probe.once('listening', resolve))
    const address = probe.address()
    if (address === null || typeof address === 'string') throw new Error('expected a TCP address')
    await new Promise<void>((resolve, reject) =>
      probe.close((err) => (err ? reject(err) : resolve())),
    )

    const offline = createClient({ baseUrl: `http://127.0.0.1:${address.port}` })
    const failure = unwrapErr(await offline.getUser('any-id'))
    expect(failure.status).toBe(NETWORK_ERROR_STATUS)
    expect(failure.error).toBeTruthy()
  })
})
