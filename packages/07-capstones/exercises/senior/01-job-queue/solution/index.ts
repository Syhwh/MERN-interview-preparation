/**
 * Prioritized in-process job queue with bounded concurrency, retries with
 * backoff, per-attempt timeouts, and typed lifecycle events.
 *
 * See README.md for the full contract and SOLUTION.md for the design notes.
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

interface QueuedJob {
  readonly seq: number
  readonly priority: number
  readonly id: string | undefined
  readonly fn: (ctx: JobContext) => Promise<unknown>
  readonly resolve: (value: unknown) => void
  readonly reject: (reason: unknown) => void
}

type ListenerRegistry = {
  [E in JobQueueEvent]: Set<(payload: JobQueueEventMap[E]) => void>
}

const defaultBackoffMs = (attempt: number): number => 100 * 2 ** (attempt - 1)

export function createJobQueue(options: JobQueueOptions = {}): JobQueue {
  const { concurrency = 1, retries = 0, backoffMs = defaultBackoffMs, timeoutMs } = options
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new RangeError(`concurrency must be an integer >= 1, got ${concurrency}`)
  }
  if (!Number.isInteger(retries) || retries < 0) {
    throw new RangeError(`retries must be an integer >= 0, got ${retries}`)
  }
  if (timeoutMs !== undefined && !(timeoutMs > 0)) {
    throw new RangeError(`timeoutMs must be > 0, got ${timeoutMs}`)
  }

  /** Ready list, ordered by priority desc then insertion order (seq asc). */
  const queued: QueuedJob[] = []
  let activeCount = 0
  let paused = false
  let nextSeq = 0
  let resumeWaiters: Array<() => void> = []
  let idleWaiters: Array<() => void> = []

  const listeners: ListenerRegistry = {
    active: new Set(),
    completed: new Set(),
    failed: new Set(),
    retry: new Set(),
    idle: new Set(),
  }

  function emit<E extends JobQueueEvent>(event: E, payload: JobQueueEventMap[E]): void {
    // Snapshot: reentrant subscribe/unsubscribe must not skip or double-fire.
    for (const listener of [...listeners[event]]) listener(payload)
  }

  function isIdle(): boolean {
    // A paused queue is never idle — it is suspended (see README §8).
    return !paused && activeCount === 0 && queued.length === 0
  }

  /** Fire 'idle' and release onIdle() waiters on a transition into the idle state. */
  function settleIdle(): void {
    if (!isIdle()) return
    emit('idle', undefined)
    const waiters = idleWaiters
    idleWaiters = []
    for (const waiter of waiters) waiter()
  }

  /** Binary-insert keeping priority desc, insertion order within equal priority. */
  function insertByPriority(job: QueuedJob): void {
    let lo = 0
    let hi = queued.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      const candidate = queued[mid]
      // mid < hi <= queued.length, so candidate is always defined.
      if (candidate !== undefined && candidate.priority >= job.priority) lo = mid + 1
      else hi = mid
    }
    queued.splice(lo, 0, job)
  }

  /** Resolves once the queue is unpaused. Callers re-check `paused` after waking. */
  function pausedGate(): Promise<void> {
    return new Promise((resolve) => resumeWaiters.push(resolve))
  }

  function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  /** Run one attempt; with `timeoutMs` set, lose the race → abort + TimeoutError. */
  async function runAttempt(fn: QueuedJob['fn'], attempt: number): Promise<unknown> {
    const controller = new AbortController()
    // The async IIFE converts a synchronous throw into a rejection.
    const attemptPromise = (async () => fn({ signal: controller.signal, attempt }))()
    if (timeoutMs === undefined) return attemptPromise

    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      return await Promise.race([
        attemptPromise,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            const error = new TimeoutError(`attempt ${attempt} timed out after ${timeoutMs}ms`)
            controller.abort(error)
            reject(error)
          }, timeoutMs)
        }),
      ])
    } finally {
      if (timer !== undefined) clearTimeout(timer)
      // If we timed out, the abandoned attempt may still reject later — mark it
      // handled so it cannot become an unhandled rejection.
      attemptPromise.catch(() => {})
    }
  }

  /** Full lifecycle of one admitted job: attempts, backoff waits, pause gates. */
  async function execute(job: QueuedJob): Promise<void> {
    for (let attempt = 1; ; attempt += 1) {
      emit('active', { id: job.id, attempt })
      let result: unknown
      try {
        result = await runAttempt(job.fn, attempt)
      } catch (error) {
        if (attempt > retries) {
          job.reject(error)
          emit('failed', { id: job.id, error })
          return
        }
        const delayMs = backoffMs(attempt)
        emit('retry', { id: job.id, attempt, delayMs, error })
        await sleep(delayMs)
        // The backoff may expire mid-pause: the retry must not start until resume().
        while (paused) await pausedGate()
        continue
      }
      job.resolve(result)
      emit('completed', { id: job.id, result })
      return
    }
  }

  /** The single scheduler: consulted on add, on settle, and on resume. */
  function startNext(): void {
    while (!paused && activeCount < concurrency) {
      const job = queued.shift()
      if (job === undefined) return
      activeCount += 1
      // execute() never rejects: every failure path is caught and routed to
      // job.reject, so this floating promise is safe.
      void execute(job).finally(() => {
        activeCount -= 1
        startNext()
        settleIdle()
      })
    }
  }

  function add<T>(jobFn: (ctx: JobContext) => Promise<T>, opts?: AddOptions): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const job: QueuedJob = {
        seq: nextSeq++,
        priority: opts?.priority ?? 0,
        id: opts?.id,
        fn: jobFn,
        // The ready list stores heterogeneous result types, so it holds them as
        // `unknown`; this resolve only ever receives this job's own T.
        resolve: resolve as (value: unknown) => void,
        reject,
      }
      insertByPriority(job)
      startNext()
    })
  }

  return {
    add,
    get size() {
      return queued.length
    },
    get active() {
      return activeCount
    },
    pause() {
      paused = true
    },
    resume() {
      if (!paused) return
      paused = false
      const waiters = resumeWaiters
      resumeWaiters = []
      for (const waiter of waiters) waiter()
      startNext()
      settleIdle()
    },
    onIdle() {
      if (isIdle()) return Promise.resolve()
      return new Promise((resolve) => idleWaiters.push(resolve))
    },
    clear() {
      if (queued.length === 0) return
      const cancelled = queued.splice(0)
      for (const job of cancelled) {
        job.reject(new CancelledError(`job${job.id === undefined ? '' : ` '${job.id}'`} cancelled by clear()`))
      }
      settleIdle()
    },
    on(event, listener) {
      listeners[event].add(listener)
      return () => {
        listeners[event].delete(listener)
      }
    },
  }
}
