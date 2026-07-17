/**
 * Typed API client for the /notes API.
 *
 * One `request()` core does fetch → classify (network / HTTP error / contract
 * violation / ok) → validated Result; the public methods are one-liners on top.
 * Validating *responses* is the point: a client that casts `await res.json()`
 * to `Note` is `any` wearing a type annotation, so this one runs every body
 * through the shared schema and reports drift as a distinct failure channel.
 */
import { z } from 'zod'
import { ApiErrorSchema, NoteSchema } from './contract.js'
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

const NoteListSchema = z.array(NoteSchema)
/** A 204 carries no body; `.json()` fails and yields `undefined`, which this accepts. */
const NoContentSchema = z.void()

const JSON_HEADERS = { 'content-type': 'application/json' }

function describeUnknown(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function summarizeIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
    .join('; ')
}

function toResultIssues(error: z.ZodError): ResultIssue[] {
  return error.issues.map((issue) => ({ path: issue.path, message: issue.message }))
}

export function createClient(options: ClientOptions): ApiClient {
  const { fetchImpl = fetch } = options
  const root = options.baseUrl.replace(/\/+$/, '')

  async function request<T>(
    schema: z.ZodType<T, z.ZodTypeDef, unknown>,
    path: string,
    init?: RequestInit,
  ): Promise<Result<T>> {
    let response: Response
    try {
      response = await fetchImpl(`${root}${path}`, init)
    } catch (error) {
      return {
        ok: false,
        status: NETWORK_ERROR_STATUS,
        error: `network error: ${describeUnknown(error)}`,
      }
    }

    // A non-JSON / empty body is never fatal here — it just parses as undefined.
    const body: unknown = await response.json().catch(() => undefined)

    if (!response.ok) {
      const parsed = ApiErrorSchema.safeParse(body)
      if (parsed.success) {
        const { message, issues } = parsed.data.error
        return {
          ok: false,
          status: response.status,
          error: message,
          ...(issues !== undefined ? { issues } : {}),
        }
      }
      return {
        ok: false,
        status: response.status,
        error: `HTTP ${response.status}: unrecognized error body`,
      }
    }

    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      return {
        ok: false,
        status: CONTRACT_VIOLATION_STATUS,
        error: `contract violation: ${summarizeIssues(parsed.error)}`,
        issues: toResultIssues(parsed.error),
      }
    }
    return { ok: true, data: parsed.data }
  }

  return {
    createNote(input) {
      return request(NoteSchema, '/notes', {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify(input),
      })
    },
    getNote(id) {
      return request(NoteSchema, `/notes/${encodeURIComponent(id)}`)
    },
    listNotes() {
      return request(NoteListSchema, '/notes')
    },
    deleteNote(id) {
      return request(NoContentSchema, `/notes/${encodeURIComponent(id)}`, { method: 'DELETE' })
    },
  }
}
