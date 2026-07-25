/**
 * The orchestration YOU design: a bounded-concurrency queue driving a typed
 * client that POSTs each request to the link service, over the real wire, with
 * retries. README.md states the INVARIANTS; the strategy is yours.
 *
 * What must be observably true of `runWorkload`:
 * - It resolves with one `CreateOutcome` per request, in input order, and
 *   NEVER rejects — a request that fails every attempt becomes an `ok: false`
 *   outcome (a typed error, not a throw).
 * - No more than `concurrency` outbound requests are ever in flight at once —
 *   including retries. (Whether the queue's slot count IS that bound, or you
 *   bound it separately, is your decision — record it in DECISION.md.)
 * - Transient failures are retried up to `retries` times with `backoffMs`.
 * - Every response is validated against the contract: a malformed body is
 *   surfaced as an `ok: false` outcome with `status: CONTRACT_VIOLATION_STATUS`.
 * - `fetchImpl` (optional) is threaded down to whatever does the requests, so a
 *   caller can inject the wire. Defaults to the global `fetch`.
 */
import type { Link } from './contract.js'

/** Sentinel status: the request never reached a responding server. */
export const NETWORK_ERROR_STATUS = 0
/** Sentinel status: the server answered 2xx but off-contract. */
export const CONTRACT_VIOLATION_STATUS = -1

/** Outcome of one logical create — never a throw; failures are data. */
export type CreateOutcome =
  | { ok: true; record: Link }
  | { ok: false; status: number; error: string }

export interface WorkloadRequest {
  url: string
}

export interface WorkloadConfig {
  baseUrl: string
  requests: WorkloadRequest[]
  /** Max outbound requests in flight at once. */
  concurrency: number
  /** Extra attempts after the first failure. */
  retries: number
  /** Delay before re-attempting, given the failed attempt number (1-based). */
  backoffMs?: (attempt: number) => number
  /** Injectable wire. Defaults to the global `fetch`. */
  fetchImpl?: typeof fetch
}

export interface WorkloadResult {
  results: CreateOutcome[]
}

/** Drive every request through the queue+client against the service. */
export function runWorkload(_config: WorkloadConfig): Promise<WorkloadResult> {
  throw new Error('Not implemented')
}
