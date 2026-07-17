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

- First call fires immediately (leading edge).
- Calls inside the window are suppressed; a burst yields at most one trailing call.
- The trailing call uses the **last** args, and fires at the window's end.
- `trailing: false` suppresses the trailing call entirely.
- Exact boundary: advancing `waitMs - 1` does not fire the trailing call; one more does.
- `.cancel()` drops the pending trailing call; a later call fires fresh.
- `this`-binding is preserved on both the leading and trailing invocations.

## Constraints

- No external libraries. Plain modern JS (ESM), `setTimeout`/`clearTimeout`.
- Do not busy-wait or poll a clock. Drive the window from a single timer.
- Tests drive time with `vi.useFakeTimers()` / `vi.advanceTimersByTime()`.

## Example

```js
const send = throttle((pos) => analytics.track(pos), 1000)
element.addEventListener('scroll', (e) => send(e.target.scrollTop))
// fires once now, then at most once per second while scrolling continues
```

## What a strong answer looks like

- One timer as the window gate: `timer === null` means "window open for a leading fire".
- Stores the latest suppressed `args`/`this` so the trailing call replays the last one — not the first.
- Treats the trailing invocation as the leading edge of the next window (no double-fire, no gap).
- Distinguishes this **time-based** throttle from a **concurrency** limiter out loud — knowing both share the name is a senior signal.
- Forwards `this` via `fn.apply(this, args)` on both edges; `.cancel()` clears the timer and the pending args together.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/12-throttle-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/12-throttle-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
