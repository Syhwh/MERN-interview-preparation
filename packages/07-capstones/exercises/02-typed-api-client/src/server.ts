/**
 * Express 5 server for the /users API.
 *
 * All request validation goes through the shared contract schemas; all error
 * responses conform to `ApiErrorSchema`. One route — GET /users/:id/legacy —
 * deliberately violates the contract (missing `email`) to simulate a drifted
 * legacy server for the client-validation test.
 *
 * See README.md for the full contract.
 */
import type { Express } from 'express'
import type { Role, User } from './contract.js'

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
  throw new Error('Not implemented')
}

/**
 * Build the app. Routes:
 * - POST  /users            → 201 User | 400 ApiError (zod issues)
 * - GET   /users?role=      → 200 User[] | 400 ApiError
 * - GET   /users/:id        → 200 User | 404 ApiError
 * - PATCH /users/:id        → 200 User | 400 | 404 ApiError
 * - GET   /users/:id/legacy → 200 drifted body (missing email) | 404 ApiError
 */
export function createServer(repo: UserRepo): Express {
  throw new Error('Not implemented')
}
