# 11 — Debounce

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: timers, closures, `this`, fake timers

## Statement

A search box fires a request on every keystroke; a resize handler runs dozens of times a
second. **Debounce** collapses a rapid burst of calls into a single invocation that runs
once the caller goes quiet for `waitMs`. Each new call inside the window pushes the timer
back — only the trailing call, with its args, actually runs.

Implement `debounce(fn, waitMs, options?)`. It returns a wrapper around `fn` plus three
control methods.

```js
const run = debounce(fn, 200, { leading: false }) // trailing-only (default)
run(a); run(b); run(c) // only the (c) call fires, 200ms after the last call
run.cancel()           // drop the pending call
run.flush()            // fire the pending call now, return its result
run.pending()          // is a trailing call scheduled?
```

## Requirements

1. `debounce(fn, waitMs, options?)` returns a function that, when called repeatedly,
   invokes `fn` only once — `waitMs` after the **last** call in the burst.
2. The trailing invocation uses the **last** call's arguments and `this`.
3. The wrapper returns the **most recent actual result** of `fn` (or `undefined` before
   the first invocation).
4. `options.leading` (default `false`): when `true`, `fn` also fires **immediately** on
   the first call of a burst. A trailing call still fires if more calls arrive during the
   window; an isolated leading call does not fire twice.
5. `.cancel()` discards any pending trailing invocation. The next call begins a fresh burst.
6. `.flush()` invokes a pending trailing call immediately and returns its result; with
   nothing pending it is a no-op that returns the last result.
7. `.pending()` returns whether a trailing invocation is currently scheduled.

## Constraints

- No external libraries. Plain modern JS (ESM), `setTimeout`/`clearTimeout`.
- Do not busy-wait. At most one live timer at a time.
- Tests drive time with `vi.useFakeTimers()` / `vi.advanceTimersByTime()`.

## Decision (record before you implement)

You are building **debounce** here — but the senior signal is knowing *when debounce is
the right tool at all* versus reaching for **throttle** (`mid/12`). Debounce waits for the
caller to go quiet (settle-based; every call resets the timer); throttle fires at a steady
rate during a sustained burst (rate-based). They are not interchangeable — using one where
the other belongs is a real bug. Record the distinction, and a concrete UI/event scenario
for each, in `DECISION.md` before you code.

## Example

```js
const save = debounce((draft) => api.save(draft), 500)
onInput(() => save(currentDraft)) // one save 500ms after typing stops
window.onbeforeunload = () => save.flush() // don't lose the last edit
```

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/11-debounce-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/11-debounce-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
