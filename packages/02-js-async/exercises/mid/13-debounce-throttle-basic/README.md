# 13 — Debounce & Throttle (the basics)

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: rate limiting, timers, closures, `this`/argument forwarding

## Statement

A search box fires a request on every keystroke; a scroll handler runs hundreds of
times a second; a "Save" button gets double-clicked. The two classic tools for taming
call floods are **debounce** and **throttle**, and the single most common interview
stumble is not knowing which one you actually want.

The mental model:

- **`debounce` = wait for quiet.** Every call resets a timer; the function runs only
  once the caller has stopped calling for `waitMs`. Great for "do it when they're done"
  — typeahead search, autosave, resize-settled layout.
- **`throttle` = at most once per interval.** The function runs immediately on the first
  call, then no more than once every `waitMs` no matter how fast the calls come. Great
  for "keep up but don't flood" — scroll/mousemove handlers, analytics pings, progress
  bars.

Implement both in one module, with a fixed, opinionated behavior each (no options
objects — those live in the sibling deep-dive exercises).

```js
const onSearch = debounce(runSearch, 300)   // fires 300ms after the last keystroke
const onScroll = throttle(trackScroll, 100) // fires now, then every 100ms while scrolling
```

## Requirements

1. `debounce(fn, waitMs)` returns a debounced wrapper (**trailing edge**):
   - Each call (re)starts the timer. `fn` runs once, `waitMs` after the *last* call.
   - It runs with the **latest** arguments and the `this` from that last call.
   - `.cancel()` discards any pending trailing call.
2. `throttle(fn, waitMs)` returns a throttled wrapper (**leading edge + one trailing**):
   - The first call in an idle period invokes `fn` **immediately** (leading edge).
   - Further calls inside the window do not invoke `fn`, but the **last** of them
     schedules a single trailing call at the end of the window (latest args + `this`).
   - A lone leading call with no follow-ups produces **no** trailing call.
   - `.cancel()` discards any pending trailing call.
3. Neither wrapper needs a return value from the wrapped `fn` (they fire asynchronously).

## Edge cases you must handle

- Debounce: a burst of calls collapses into exactly one trailing invocation.
- Debounce: a call arriving mid-wait resets the timer (fires only after true quiet).
- Debounce: the trailing call uses the arguments (and `this`) of the *last* call.
- Debounce: fires exactly at the `waitMs` boundary, not before.
- Throttle: the leading call fires synchronously, before any timer advances.
- Throttle: a burst yields one leading + one trailing call, no more.
- Throttle: a single call yields the leading call only (no phantom trailing).
- Both: `.cancel()` drops a pending trailing call so it never runs.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Use `setTimeout`/`clearTimeout` — no busy-waiting, no polling.
- `vi.useFakeTimers()` drives the tests; use `Date.now()` for timestamps if you need them.

## Example

```js
let saved = 0
const save = debounce(() => saved++, 300)
save(); save(); save()   // three rapid calls
// ...300ms after the last call → saved === 1

let pings = 0
const ping = throttle(() => pings++, 1000)
ping()  // pings === 1  (leading, immediate)
ping()  // still 1 — inside the window; a trailing call is now scheduled
// ...1000ms later → pings === 2  (trailing)
```

## What a strong answer looks like

- Debounce is a single `clearTimeout` + `setTimeout` per call — the timer *is* the state.
- Captures `this` and `args` on every call and reads them at fire time, so the trailing
  invocation reflects the *latest* call, not a stale closure.
- Throttle tracks the last-invoke timestamp to decide leading vs. windowed, and schedules
  at most one trailing timer — never stacks timers under a fast call stream.
- Only schedules a trailing call when a call actually landed during the window; a lone
  leading call leaves nothing behind.
- `.cancel()` clears the timer *and* the retained args/this so nothing leaks or echoes.
- Can articulate the "wait for quiet vs. at most once per interval" distinction crisply.

## Siblings (go deeper)

- `11-debounce-basic` / `12-throttle-basic` — each with `leading`/`trailing` option flags.
- `senior/05-debounce-throttle` — the full lodash-style build: `maxWait`, `flush()`,
  `pending()`, and the insight that throttle *is* debounce with `maxWait === wait`.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/13-debounce-throttle-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/13-debounce-throttle-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
