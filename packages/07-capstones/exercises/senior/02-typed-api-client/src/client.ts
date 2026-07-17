/**
 * Typed API client for the /users API.
 *
 * Never throws: every method returns a Result. Every response body — success
 * or error — is validated against the shared contract schemas.
 *
 * See README.md for the full contract.
 */
import type { CreateUserInput, Role, UpdateUserInput, User } from './contract.js'

export interface ResultIssue {
  path: (string | number)[]
  message: string
}

/**
 * Discriminated result. Failure channels are distinguishable by `status`:
 * - HTTP status (>= 400): the server answered with an ApiError
 * - NETWORK_ERROR_STATUS (0): fetch itself failed (DNS, refused, aborted)
 * - CONTRACT_VIOLATION_STATUS (-1): 2xx answer whose body broke the contract
 */
export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; issues?: ResultIssue[] }

/** Sentinel status: the request never reached a responding server. */
export const NETWORK_ERROR_STATUS = 0
/** Sentinel status: the server answered 2xx but off-contract. */
export const CONTRACT_VIOLATION_STATUS = -1

export interface ClientOptions {
  baseUrl: string
  fetchImpl?: typeof fetch
}

export interface ApiClient {
  createUser(input: CreateUserInput): Promise<Result<User>>
  getUser(id: string): Promise<Result<User>>
  /** Calls the drifted legacy endpoint — exists to prove response validation. */
  getUserLegacy(id: string): Promise<Result<User>>
  listUsers(filter?: { role?: Role }): Promise<Result<User[]>>
  updateUser(id: string, patch: UpdateUserInput): Promise<Result<User>>
}

export function createClient(options: ClientOptions): ApiClient {
  throw new Error('Not implemented')
}
