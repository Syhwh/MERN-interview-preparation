# 05 — Debounce & Throttle

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: timers, closures, `this` forwarding, rate limiting, cancellation

## Statement

Your app fires expensive work off noisy event streams: autosave on keystrokes, resize
recalculation, scroll-position analytics, search-as-you-type. The team keeps hand-rolling
`setTimeout` wrappers and keeps getting them subtly wrong — lost `this`, stale arguments,
bursts that never settle, pending calls that survive component teardown. You are writing
the shared utility, so the semantics have to be exact.

Implement `debounce(fn, waitMs, options?)` and `throttle(fn, waitMs, options?)`. Both
return a wrapper you call in place of `fn`; the wrapper decides *when* `fn` actually runs.

```js
const debounced = debounce(save, 100, {
  leading: false,   // invoke on the first call of a burst
  trailing: true,   // invoke after the burst goes quiet for waitMs
  maxWaitMs: 400,   // never wait longer than this between invocations
})
debounced.cancel()  // discard any pending invocation
debounced.flush()   // invoke a pending invocation right now
debounced.pending() // is an invocation currently scheduled?

const throttled = throttle(track, 100, { leading: true, trailing: true })
```

Hint: throttle is not a second algorithm. `throttle(fn, wait)` is exactly
`debounce(fn, wait, { leading: true, trailing: true, maxWaitMs: wait })` — a debounce
whose maximum wait equals its wait. You may implement throttle standalone, but you should
be able to explain the equivalence.

## Requirements

1. `debounce(fn, waitMs, options?)` — options `{ leading = false, trailing = true, maxWaitMs }`.
   A **burst** is a run of calls each less than `waitMs` apart. With defaults, `fn` runs
   once, `waitMs` after the burst's last call.
2. **Boundary is exact**: a call at `t=0` with `waitMs: 100` must NOT have fired at
   `t=99` and MUST have fired at `t=100`.
3. The **trailing** invocation uses the *last* call's `this` and arguments.
4. `leading: true` invokes immediately on the **first call of a burst**. With
   `leading` and `trailing` both true, the trailing invocation happens **only if there
   was more than one call** during the wait (the leading call alone must not fire twice).
5. `maxWaitMs` guarantees an invocation at least every `maxWaitMs` even under constant
   calls (a burst that never goes quiet still makes progress).
6. The wrapper returns the result of the **most recent actual invocation** of `fn`
   (`undefined` before any). Calls that don't invoke return the stale result.
7. `.cancel()` discards all pending state — nothing pending fires, and the next call
   starts a **fresh burst** (with `leading: true` it fires immediately again).
8. `.flush()` invokes the pending invocation immediately and returns its result. With
   nothing pending it is a no-op that returns the last result.
9. `.pending()` returns `true` iff an invocation is currently scheduled.
10. Scheduling is **timer-driven** (`setTimeout`), never `Date.now()` polling loops — a
    jump in system time with no timer ticks must not fire anything.
11. `throttle(fn, waitMs, options?)` — options `{ leading = true, trailing = true }`
    (note the different `leading` default). Under constant calls it invokes at most once
    per `waitMs`, and the trailing invocation delivers the last call's arguments.

## Edge cases you must handle

- Exact boundary: not fired after `waitMs - 1`, fired at exactly `waitMs`
- A rapid burst collapses into one trailing invocation carrying the last call's args
- Two bursts separated by more than `waitMs` → two invocations
- `leading + trailing` with a **single** call in the burst → exactly one invocation
- `maxWaitMs` firing mid-burst under constant calls (and again every `maxWaitMs`)
- `cancel()` then call again → fresh burst (leading fires again immediately)
- `cancel()` with something pending → it never fires
- `flush()` with nothing pending → no-op, returns last result
- `this` binding: the trailing invocation sees the `this` of the last call
- System-time jump (no timer ticks) fires nothing; timers afterwards still fire
- Throttle: `leading: false` delays the first invocation to the wait boundary;
  `trailing: false` drops the trailing call

## Pinned defined behavior

These edges were underspecified; the suite pins them to the reference semantics:

- `leading: false` **and** `trailing: false` → the wrapper never invokes `fn` at all
  (both edges disabled); `flush()` on it returns the last result (`undefined`).
- `.cancel()` returns `undefined`; `.flush()` returns the invocation result (or the last
  result when nothing is pending).
- A trailing invocation whose `fn` calls the wrapper again starts a **fresh** burst — the
  wrapper is reentrant and leaves no dangling timer once the recursion settles.
- The throttle/debounce equivalence is exact: `throttle(fn, wait)` yields the byte-for-byte
  same invocation stream as `debounce(fn, wait, { leading: true, trailing: true, maxWaitMs: wait })`.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Use `setTimeout`/`clearTimeout` for scheduling — no polling intervals.
- O(1) state per wrapper: no arrays of queued calls, no timestamps-per-call history.
- Do not invoke `fn` more than the semantics demand — every extra invocation is a bug.

## Example

```js
let calls = []
const log = debounce((msg) => { calls.push(msg); return calls.length }, 100)

log('a')          // returns undefined (nothing invoked yet)
// t=50
log('b')          // burst continues, timer restarts
// t=150 — quiet for 100ms since last call
// → fn('b') fires: calls === ['b']

const hot = throttle((x) => x, 100)
hot(1)            // t=0: leading fire → returns 1
hot(2)            // t=30: throttled, returns 1
hot(3)            // t=60: throttled, returns 1
// t=100 → trailing fire with the LAST args: fn(3)
```

## What a senior answer looks like

- One core algorithm: `throttle` is expressed as (or shown equivalent to) debounce with
  `maxWaitMs === waitMs` — not a second copy-pasted state machine
- Tracks `lastCallTime` / `lastInvokeTime` and derives "should invoke" from them, instead
  of accumulating flags for every branch combination
- One live timer at a time, re-armed with the *remaining* wait — not a timer per call
- `fn.apply(lastThis, lastArgs)` with stored call context — arrow-function wrappers that
  eat `this` are an instant tell
- Clears stored `args`/`this` after invoking so `leading+trailing` can't double-fire on a
  single call, and `cancel` can't leak references
- Knows the `flush`/`cancel`/`pending` contract cold and can articulate why failure to
  cancel on teardown is a memory-leak/use-after-free hazard in UI code

## Run

- `pnpm vitest run packages/02-js-async/exercises/senior/05-debounce-throttle` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/senior/05-debounce-throttle` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
