/**
 * Typed API client for the /notes API.
 *
 * Never throws on an HTTP error: every method returns a `Result`. Every
 * response body is validated against the shared contract schema, so a server
 * that has drifted off-contract is caught at the boundary instead of leaking
 * `undefined` into business logic.
 *
 * See README.md for the full contract.
 *
 * STUB NOTE: `createClient` throws `Not implemented`.
 */
import type { CreateNoteInput, Note } from './contract.js'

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
  createNote(input: CreateNoteInput): Promise<Result<Note>>
  getNote(id: string): Promise<Result<Note>>
  listNotes(): Promise<Result<Note[]>>
  /** Resolves to `{ ok: true, data: undefined }` on a successful 204. */
  deleteNote(id: string): Promise<Result<void>>
}

export function createClient(options: ClientOptions): ApiClient {
  throw new Error('Not implemented')
}
