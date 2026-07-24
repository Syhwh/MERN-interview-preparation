# 01 — Prioritized Job Queue

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: concurrency control, retries & backoff, AbortSignal, event design, lifecycle state machines

## Statement

Your worker service fans out to third-party APIs: image renders, webhook deliveries,
export jobs. Today every subsystem hand-rolls its own `Promise.all` batching, its own
retry loop, and its own "are we done yet?" bookkeeping — and each copy has a different
bug. You are asked to design the shared primitive: an **in-process prioritized job
queue** with bounded concurrency, retries with backoff, timeouts, and a small event
surface that dashboards can subscribe to.

This is a design exercise as much as a coding one. The API below is the agreed
contract; the interesting work is the lifecycle semantics — what "idle" means while
paused, what happens when a retry's backoff expires mid-pause, how `clear()` interacts
with a running job. Every one of those is pinned by a test.

Implement `createJobQueue(options?)` in `src/index.ts`:

```ts
const queue = createJobQueue({
  concurrency: 4,                                  // default 1 — max jobs in flight
  retries: 2,                                      // default 0 — extra attempts after the first
  backoffMs: (attempt) => 100 * 2 ** (attempt - 1), // default — delay after failed attempt N
  timeoutMs: 5_000,                                // optional — per-attempt time limit
})

const result = await queue.add(
  async ({ signal, attempt }) => fetchRender(url, { signal }),
  { priority: 10, id: 'render:42' },
)
```

## Requirements

1. **`add(jobFn, opts?)` → `Promise<T>`.** `jobFn: (ctx: { signal: AbortSignal; attempt: number }) => Promise<T>`.
   The returned promise settles with the job's **final** outcome: the value of the
   first successful attempt, or the **last error** once retries are exhausted.
   `opts` is `{ priority?: number; id?: string }` (defaults: priority `0`, id
   `undefined`). Duplicate ids are allowed — `id` exists only to correlate events.
2. **Scheduling.** Higher `priority` runs first; equal priorities run in **insertion
   order (stable FIFO)**. Negative priorities are valid and sort after the default `0`.
   Jobs start as soon as capacity allows (synchronously from `add` when a slot is free).
3. **Concurrency.** At most `concurrency` jobs are in flight at any instant — ever. A
   job occupies its slot for its whole lifecycle: all attempts **and the backoff waits
   between them**.
4. **Counters.** `size` = jobs waiting to start their first attempt (queued, not
   running). `active` = jobs admitted and not yet settled (includes backoff waits).
5. **Retries.** A failed attempt (rejection, synchronous throw, or timeout) is retried
   up to `retries` times. After failed attempt `n` the queue waits `backoffMs(n)` ms,
   then re-attempts. When attempts are exhausted, `add`'s promise rejects with the last
   error and a `failed` event fires.
6. **Timeouts.** With `timeoutMs`, an attempt that exceeds it has its `signal` aborted
   (reason: a `TimeoutError`) and the attempt **fails with a `TimeoutError`** even if
   the job function ignores the signal. Timeouts are retryable failures.
7. **`pause()` / `resume()`.** Pausing stops jobs from **starting** — both first
   attempts and retry attempts whose backoff has expired. Running attempts finish
   normally. `resume()` restarts scheduling. Both are idempotent.
8. **Idle.** The queue is *idle* when `!paused && size === 0 && active === 0`. A paused
   queue is never idle — it is suspended. `onIdle()` resolves immediately if idle,
   otherwise on the next transition into idle. The `'idle'` event fires exactly once
   per transition into idle (once per drain — not once per settled job), including the
   transition caused by `resume()` over an empty queue.
9. **`clear()`.** Rejects every **queued** job's `add` promise with a `CancelledError`
   and empties the queue. Running jobs (including those in backoff) are unaffected.
10. **Events.** `on(event, listener)` returns an unsubscribe function. Typed payloads:

    | Event       | Payload                                                              | Fires |
    |-------------|----------------------------------------------------------------------|-------|
    | `active`    | `{ id, attempt }`                                                    | at the start of **every** attempt |
    | `completed` | `{ id, result }`                                                     | after the job's promise resolves |
    | `failed`    | `{ id, error }`                                                      | after retries are exhausted |
    | `retry`     | `{ id, attempt, delayMs, error }`                                    | when attempt `attempt` failed and a retry is scheduled |
    | `idle`      | *(none)*                                                             | on every transition into the idle state |

    `active` always precedes `completed`/`failed` for the same job. Listeners may call
    queue methods reentrantly (e.g. `add` inside a `completed` handler).
11. Export `createJobQueue`, `CancelledError`, `TimeoutError`, and the public types
    (`JobQueue`, `JobQueueOptions`, `AddOptions`, `JobContext`, `JobQueueEventMap`).
12. Validate options: `concurrency` must be an integer ≥ 1, `retries` an integer ≥ 0,
    `timeoutMs` (if given) > 0 — throw `RangeError` otherwise.

## Edge cases you must handle

- Backoff delays follow `backoffMs(attempt)` exactly (default: 100, 200, 400, …) —
  the retry must not start one millisecond early
- Pause during a backoff wait: the timer may expire, but the retry attempt must not
  start until `resume()`
- `onIdle()` resolves only after in-flight retries settle — not when the queue merely
  looks empty
- `clear()` while paused: queued jobs reject, the paused runner stays consistent, and
  `resume()` over the now-empty queue emits `idle`
- `add()` from inside a `completed` listener: the new job runs, and only one `idle`
  fires after the whole chain drains
- `onIdle()` on a fresh queue with zero jobs resolves immediately
- A job function that **throws synchronously** (instead of rejecting) is a normal,
  retryable failure
- A timed-out attempt's `signal` is aborted; the job promise left behind must not
  cause an unhandled rejection when it eventually settles
- Negative priority; duplicate ids; concurrency high-water mark never exceeded under
  a burst of adds

## Constraints

- No external libraries. Node built-ins (`AbortController`, `setTimeout`) only.
- Strict TypeScript: no `any`, no `@ts-ignore`; the file must compile under
  `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- No polling/busy-waiting: state transitions must be event-driven (promise
  resolution, timer callbacks) — the test suite runs entirely on fake timers.
- `CancelledError` and `TimeoutError` are provided in the stub — keep them as-is so
  `instanceof` checks in consumers keep working.

## Decision (record before you implement)

One design decision the spec leaves open: when a job is waiting out its **backoff** delay
before a retry, does it **hold** a concurrency slot or **release** it for another queued
job? Both are defensible — holding is simpler with a bounded worst case; releasing gives
higher throughput under partial failure at the cost of real state-machine complexity. The
shipped suite does not observe this, so decide and defend it in `DECISION.md` before you
build — and make your own tests demonstrate the slot behavior you chose.

## Example

```ts
const queue = createJobQueue({ concurrency: 2, retries: 1 })

queue.on('retry', ({ id, attempt, delayMs }) =>
  log.warn(`${id} failed attempt ${attempt}, retrying in ${delayMs}ms`))

const urgent = queue.add(async () => 'jump the line', { priority: 100, id: 'p100' })
const bulk = ['a', 'b', 'c'].map((k) => queue.add(async () => fetchThing(k), { id: k }))

queue.pause()          // in-flight jobs finish; nothing new starts
queue.resume()
await queue.onIdle()   // everything (including retries) has settled
```

## Run

- `pnpm vitest run packages/07-capstones/exercises/senior/01-job-queue` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/07-capstones/exercises/senior/01-job-queue` verifies the reference.
