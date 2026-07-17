/**
 * Prioritized in-process job queue with bounded concurrency, retries with
 * backoff, per-attempt timeouts, and typed lifecycle events.
 *
 * See README.md for the full contract.
 */

/** Rejection reason for jobs removed from the queue by `clear()`. */
export class CancelledError extends Error {
  constructor(message = 'job cancelled before it started') {
    super(message)
    this.name = 'CancelledError'
  }
}

/** Failure reason for attempts that exceed `timeoutMs`. */
export class TimeoutError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TimeoutError'
  }
}

/** Passed to every job attempt. */
export interface JobContext {
  /** Aborted when the attempt times out. Pass it to fetch/db calls. */
  signal: AbortSignal
  /** 1-based attempt number (1 = first try). */
  attempt: number
}

export interface JobQueueOptions {
  /** Max jobs in flight at once. Integer >= 1. Default 1. */
  concurrency?: number
  /** Extra attempts after the first failure. Integer >= 0. Default 0. */
  retries?: number
  /** Delay before re-attempting, given the failed attempt number (1-based). */
  backoffMs?: (attempt: number) => number
  /** Per-attempt time limit. The attempt's signal is aborted on expiry. */
  timeoutMs?: number
}

export interface AddOptions {
  /** Higher runs first; equal priorities are FIFO. Default 0. */
  priority?: number
  /** Correlation id surfaced in events. Duplicates allowed. */
  id?: string
}

/** Event name → payload. `on()` and `emit` are typed off this map. */
export interface JobQueueEventMap {
  active: { id: string | undefined; attempt: number }
  completed: { id: string | undefined; result: unknown }
  failed: { id: string | undefined; error: unknown }
  retry: { id: string | undefined; attempt: number; delayMs: number; error: unknown }
  idle: void
}

export type JobQueueEvent = keyof JobQueueEventMap

export interface JobQueue {
  /** Enqueue a job. Resolves/rejects with the job's final outcome. */
  add<T>(jobFn: (ctx: JobContext) => Promise<T>, opts?: AddOptions): Promise<T>
  /** Jobs waiting to start their first attempt (queued, not running). */
  readonly size: number
  /** Jobs admitted and not yet settled (includes backoff waits). */
  readonly active: number
  /** Stop starting jobs (first attempts and retries). Running attempts finish. */
  pause(): void
  /** Resume scheduling. Emits 'idle' if the queue is already drained. */
  resume(): void
  /** Resolves when `!paused && size === 0 && active === 0`; immediately if already idle. */
  onIdle(): Promise<void>
  /** Reject all queued jobs with CancelledError. Running jobs are unaffected. */
  clear(): void
  /** Subscribe to a lifecycle event. Returns an unsubscribe function. */
  on<E extends JobQueueEvent>(event: E, listener: (payload: JobQueueEventMap[E]) => void): () => void
}

export function createJobQueue(options: JobQueueOptions = {}): JobQueue {
  throw new Error('Not implemented')
}
