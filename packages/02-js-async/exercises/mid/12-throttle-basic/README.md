# 12 — Throttle (time-based)

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: timers, rate limiting, closures, `this`, fake timers

## Statement

A scroll handler that recomputes layout on every pixel, an analytics ping that would fire
hundreds of times a second — you want the work to run at most **once per time window**.
**Throttle** invokes `fn` immediately on the first call, then suppresses further calls
until the window elapses, optionally firing one trailing call at the window's end with the
most recent arguments.

Implement `throttle(fn, waitMs, options?)`. It returns a wrapper around `fn` plus a
`.cancel()` method.

```js
const onScroll = throttle(recompute, 100)        // leading + trailing (default)
const ping = throttle(track, 1000, { trailing: false }) // leading only
onScroll.cancel()                                 // drop any pending trailing call
```

> **Not the same as `10-throttle-async`.** That exercise is a **concurrency limiter** — it
> caps how many async tasks run *at the same time* (e.g. ≤ 5 in-flight fetches), regardless
> of clock time. **This** throttle is a **time-based rate limiter**: it caps how often `fn`
> runs *per unit of time*, regardless of concurrency. Same word, different concept — a
> classic interview trap. Reach for the concurrency limiter to protect a downstream from
> overload; reach for this one to protect the CPU/UI from a firehose of events.

## Requirements

1. `throttle(fn, waitMs, options?)` returns a function that invokes `fn` **immediately**
   on the first call (leading edge), then opens a `waitMs` window.
2. Calls made **inside** the window are suppressed (do not invoke `fn` right away).
3. `options.trailing` (default `true`): when `true`, one trailing call fires at the
   **end** of the window using the **last** suppressed call's arguments and `this`. When
   `false`, suppressed calls are dropped entirely.
4. The leading edge always fires — `trailing` only governs the call at the window's end.
5. After a window fully elapses with nothing pending, the next call is a fresh leading edge.
6. The wrapper returns the **most recent actual result** of `fn`.
7. `.cancel()` drops any scheduled trailing call and resets the window so the next call
   fires immediately.

## Edge cases you must handle

- `this`-binding is preserved on both the leading and trailing invocations.

## Constraints

- No external libraries. Plain modern JS (ESM), `setTimeout`/`clearTimeout`.
- Do not busy-wait or poll a clock. At most one live timer at a time.
- Tests drive time with `vi.useFakeTimers()` / `vi.advanceTimersByTime()`.

## Decision (record before you implement)

You are building **throttle** here — but the senior signal is knowing *when throttle is the
right tool at all* versus reaching for **debounce** (`mid/11`). Throttle fires at a steady
rate during a sustained burst (rate-based, leading + optional trailing); debounce waits for
the caller to go quiet (settle-based). They are not interchangeable — using one where the
other belongs is a real bug. Record the distinction, and a concrete UI/event scenario for
each, in `DECISION.md` before you code.

## Example

```js
const send = throttle((pos) => analytics.track(pos), 1000)
element.addEventListener('scroll', (e) => send(e.target.scrollTop))
// fires once now, then at most once per second while scrolling continues
```

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/12-throttle-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/12-throttle-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
