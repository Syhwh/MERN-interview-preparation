/**
 * The shared contract: zod schemas + inferred types for the /users API.
 *
 * This module is the single source of truth. The server validates requests
 * against it, the client validates responses against it, and neither declares
 * a shape of its own.
 *
 * STUB NOTE: the placeholder schemas below throw `Not implemented` at module
 * load, so importing `../src/index.js` throws until you implement them — that
 * is the intended failing state (see README). In your implementation, replace
 * the hand-written types with `z.infer` / `z.input` of the real schemas.
 */
import type { z } from 'zod'

export type Role = 'admin' | 'member'

export interface User {
  id: string
  email: string
  name: string
  role: Role
}

/** What callers send to create a user — no `id`, `role` optional (defaults to 'member'). */
export interface CreateUserInput {
  email: string
  name: string
  role?: Role | undefined
}

/** CreateUserInput after parsing — the default has been applied. */
export interface CreateUserParsed {
  email: string
  name: string
  role: Role
}

/** Partial update: strict (no unknown keys) and at least one key required. */
export interface UpdateUserInput {
  email?: string | undefined
  name?: string | undefined
  role?: Role | undefined
}

export interface ApiIssue {
  path: (string | number)[]
  message: string
}

/** The wire shape of every non-2xx response the server produces. */
export interface ApiError {
  error: {
    message: string
    status: number
    issues?: ApiIssue[] | undefined
  }
}

/** Placeholder that satisfies the type checker; evaluating it throws. */
function notImplemented(): never {
  throw new Error('Not implemented')
}

export const RoleSchema: z.ZodType<Role> = notImplemented()
export const UserSchema: z.ZodType<User> = notImplemented()
export const CreateUserInputSchema: z.ZodType<CreateUserParsed, z.ZodTypeDef, CreateUserInput> =
  notImplemented()
export const UpdateUserInputSchema: z.ZodType<UpdateUserInput> = notImplemented()
export const ApiErrorSchema: z.ZodType<ApiError> = notImplemented()
