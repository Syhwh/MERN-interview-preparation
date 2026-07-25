/**
 * The orchestration: a bounded-concurrency queue driving a typed client that
 * POSTs each request to the link service, over the real wire, with retries.
 *
 * Composition, top to bottom:
 *   runWorkload  →  createQueue (bounds concurrency, owns retry+backoff)
 *                →  createClient (validates every response against the contract)
 *                →  fetchImpl    (the injectable wire — tests wrap it to count
 *                                 in-flight requests and inject faults)
 *
 * Concurrency decision (see DECISION.md): a queue slot is held for a job's
 * WHOLE lifecycle — all attempts and the backoff waits between them — so the
 * queue's concurrency bounds outbound requests *including retries*. At most
 * `concurrency` requests are ever in flight, and the backoff of one job never
 * lets a burst of others jump the wire.
 */
import { LinkSchema, ApiErrorSchema } from './contract.js'
import type { CreateLinkInput, Link } from './contract.js'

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
  /** Max outbound requests in flight at once (queue slots). */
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

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** A retryable wire failure carrying the classified status for the final outcome. */
class WireError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'WireError'
  }
}

interface QueueOptions {
  concurrency: number
  retries: number
  backoffMs: (attempt: number) => number
}

/**
 * Minimal bounded-concurrency queue with in-slot retry+backoff. The retry loop
 * runs *inside* the occupied slot, so a job holds its slot across every backoff
 * wait — that is what makes concurrency bound the wire, retries included.
 */
function createQueue(options: QueueOptions) {
  const { concurrency, retries, backoffMs } = options
  const pending: Array<() => void> = []
  let active = 0

  function pump(): void {
    while (active < concurrency && pending.length > 0) {
      const start = pending.shift()
      start?.()
    }
  }

  async function runWithRetries<T>(fn: (attempt: number) => Promise<T>): Promise<T> {
    let lastError: unknown
    for (let attempt = 1; attempt <= retries + 1; attempt += 1) {
      try {
        return await fn(attempt)
      } catch (error) {
        lastError = error
        if (attempt <= retries) await sleep(backoffMs(attempt))
      }
    }
    throw lastError
  }

  function add<T>(fn: (attempt: number) => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const start = (): void => {
        active += 1
        runWithRetries(fn)
          .then(resolve, reject)
          .finally(() => {
            active -= 1
            pump()
          })
      }
      pending.push(start)
      pump()
    })
  }

  return { add }
}

function describeUnknown(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** Typed client for POST /links: classifies every outcome, never throws. */
function createClient(baseUrl: string, fetchImpl: typeof fetch) {
  const root = baseUrl.replace(/\/+$/, '')

  async function createLink(input: CreateLinkInput): Promise<CreateOutcome> {
    let response: Response
    try {
      response = await fetchImpl(`${root}/links`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
      })
    } catch (error) {
      return { ok: false, status: NETWORK_ERROR_STATUS, error: `network error: ${describeUnknown(error)}` }
    }

    const body: unknown = await response.json().catch(() => undefined)

    if (!response.ok) {
      const parsed = ApiErrorSchema.safeParse(body)
      const message = parsed.success ? parsed.data.error.message : `HTTP ${response.status}`
      return { ok: false, status: response.status, error: message }
    }

    const parsed = LinkSchema.safeParse(body)
    if (!parsed.success) {
      return {
        ok: false,
        status: CONTRACT_VIOLATION_STATUS,
        error: `contract violation: ${parsed.error.issues.map((i) => i.path.join('.') || '<root>').join(', ')}`,
      }
    }
    return { ok: true, record: parsed.data }
  }

  return { createLink }
}

const defaultBackoffMs = (attempt: number): number => 50 * 2 ** (attempt - 1)

/**
 * Drive every request through the queue+client against the service. Resolves
 * with one outcome per request, in input order. Never rejects: a request that
 * fails every attempt becomes an `ok: false` outcome, so one poisoned request
 * cannot sink the batch.
 */
export function runWorkload(config: WorkloadConfig): Promise<WorkloadResult> {
  const { baseUrl, requests, concurrency, retries } = config
  const backoffMs = config.backoffMs ?? defaultBackoffMs
  const fetchImpl = config.fetchImpl ?? fetch

  const client = createClient(baseUrl, fetchImpl)
  const queue = createQueue({ concurrency, retries, backoffMs })

  const outcomes = requests.map((request) =>
    queue
      .add(async () => {
        const result = await client.createLink({ url: request.url })
        // Turn a failure into a throw so the queue retries it; a success passes
        // straight through. On the final attempt this throw carries the last
        // classified status out to the outcome below.
        if (!result.ok) throw new WireError(result.status, result.error)
        return result.record
      })
      .then(
        (record): CreateOutcome => ({ ok: true, record }),
        (error): CreateOutcome =>
          error instanceof WireError
            ? { ok: false, status: error.status, error: error.message }
            : { ok: false, status: NETWORK_ERROR_STATUS, error: describeUnknown(error) },
      ),
  )

  return Promise.all(outcomes).then((results) => ({ results }))
}
