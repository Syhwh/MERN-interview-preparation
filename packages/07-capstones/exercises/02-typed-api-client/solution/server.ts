/**
 * Express 5 server for the /users API.
 *
 * Every request is validated with the shared contract schemas; every error
 * response is built through one helper so it cannot drift off ApiErrorSchema;
 * every success response is serialized through the contract so a normal route
 * cannot return an off-contract body. The one exception — GET /users/:id/legacy
 * — is a deliberate contract violation for the client-validation test.
 */
import express from 'express'
import type { Express, NextFunction, Request, Response } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { CreateUserInputSchema, RoleSchema, UpdateUserInputSchema, UserSchema } from './contract.js'
import type { ApiError, ApiIssue, Role, User } from './contract.js'

/** Minimal persistence boundary so the routes stay testable and storage-agnostic. */
export interface UserRepo {
  insert(user: User): void
  get(id: string): User | undefined
  /** Shallow-merge `patch` into the stored user. Returns undefined for unknown ids. */
  update(id: string, patch: Partial<Omit<User, 'id'>>): User | undefined
  list(role?: Role): User[]
}

/** In-memory UserRepo backed by a Map. */
export function createRepo(): UserRepo {
  const users = new Map<string, User>()
  return {
    insert(user) {
      users.set(user.id, user)
    },
    get(id) {
      return users.get(id)
    },
    update(id, patch) {
      const existing = users.get(id)
      if (existing === undefined) return undefined
      const next: User = { ...existing, ...patch }
      users.set(id, next)
      return next
    },
    list(role) {
      const all = [...users.values()]
      return role === undefined ? all : all.filter((user) => user.role === role)
    },
  }
}

/** Every error leaves through here, so ApiErrorSchema conformance is structural. */
function sendError(res: Response, status: number, message: string, zodError?: z.ZodError): void {
  const issues = zodError?.issues.map(
    (issue): ApiIssue => ({ path: issue.path, message: issue.message }),
  )
  const body: ApiError = {
    error: { message, status, ...(issues !== undefined ? { issues } : {}) },
  }
  res.status(status).json(body)
}

const ListUsersQuerySchema = z.object({ role: RoleSchema.optional() })

export function createServer(repo: UserRepo): Express {
  const app = express()
  app.use(express.json())

  app.post('/users', (req, res) => {
    const parsed = CreateUserInputSchema.safeParse(req.body)
    if (!parsed.success) return sendError(res, 400, 'invalid user payload', parsed.error)
    const user: User = { id: randomUUID(), ...parsed.data }
    repo.insert(user)
    res.status(201).json(UserSchema.parse(user))
  })

  app.get('/users', (req, res) => {
    const query = ListUsersQuerySchema.safeParse(req.query)
    if (!query.success) return sendError(res, 400, 'invalid query', query.error)
    res.json(z.array(UserSchema).parse(repo.list(query.data.role)))
  })

  app.get('/users/:id', (req, res) => {
    const user = repo.get(req.params.id)
    if (user === undefined) return sendError(res, 404, `user '${req.params.id}' not found`)
    res.json(UserSchema.parse(user))
  })

  app.patch('/users/:id', (req, res) => {
    const parsed = UpdateUserInputSchema.safeParse(req.body)
    if (!parsed.success) return sendError(res, 400, 'invalid update payload', parsed.error)
    // Rebuild the patch key-by-key: under exactOptionalPropertyTypes a zod
    // partial (`email?: string | undefined`) is not assignable to
    // Partial<User> (`email?: string`), and spreading a present-but-undefined
    // key into the stored user would be a bug anyway.
    const patch: Partial<Omit<User, 'id'>> = {}
    if (parsed.data.email !== undefined) patch.email = parsed.data.email
    if (parsed.data.name !== undefined) patch.name = parsed.data.name
    if (parsed.data.role !== undefined) patch.role = parsed.data.role
    const updated = repo.update(req.params.id, patch)
    if (updated === undefined) return sendError(res, 404, `user '${req.params.id}' not found`)
    res.json(UserSchema.parse(updated))
  })

  // DELIBERATE CONTRACT VIOLATION — simulates a drifted legacy server whose
  // serializer dropped `email`. Bypasses UserSchema on purpose so the client's
  // response validation has something real to catch.
  app.get('/users/:id/legacy', (req, res) => {
    const user = repo.get(req.params.id)
    if (user === undefined) return sendError(res, 404, `user '${req.params.id}' not found`)
    const { email: _dropped, ...drifted } = user
    res.json(drifted)
  })

  // Keep even framework-level failures on-contract.
  app.use((req: Request, res: Response) => {
    sendError(res, 404, `no route for ${req.method} ${req.path}`)
  })
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError) return sendError(res, 400, 'malformed JSON body')
    sendError(res, 500, 'internal server error')
  })

  return app
}
