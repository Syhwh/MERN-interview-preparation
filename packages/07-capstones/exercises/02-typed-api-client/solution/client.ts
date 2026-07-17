/**
 * Typed API client for the /users API.
 *
 * Never throws: every method returns a Result. One `request()` core does
 * fetch → classify (network / HTTP error / contract violation / ok) →
 * validated Result; the public methods are one-liners on top of it.
 */
import { z } from 'zod'
import { ApiErrorSchema, UserSchema } from './contract.js'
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

const UserListSchema = z.array(UserSchema)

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
      return { ok: false, status: NETWORK_ERROR_STATUS, error: `network error: ${describeUnknown(error)}` }
    }

    // A non-JSON body is never fatal here: it just fails the parse below.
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
    createUser(input) {
      return request(UserSchema, '/users', {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify(input),
      })
    },
    getUser(id) {
      return request(UserSchema, `/users/${encodeURIComponent(id)}`)
    },
    getUserLegacy(id) {
      return request(UserSchema, `/users/${encodeURIComponent(id)}/legacy`)
    },
    listUsers(filter) {
      const query = new URLSearchParams()
      if (filter?.role !== undefined) query.set('role', filter.role)
      const qs = query.toString()
      return request(UserListSchema, qs === '' ? '/users' : `/users?${qs}`)
    },
    updateUser(id, patch) {
      return request(UserSchema, `/users/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: JSON_HEADERS,
        body: JSON.stringify(patch),
      })
    },
  }
}
