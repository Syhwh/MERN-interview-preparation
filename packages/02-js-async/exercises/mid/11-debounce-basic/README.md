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

## Edge cases you must handle

- A burst of calls collapses to a single trailing invocation (with the last args).
- A call arriving mid-wait resets the timer — only true quiet (`waitMs` with no calls) fires.
- Exact boundary: advancing `waitMs - 1` does **not** fire; advancing one more **does**.
- `leading: true` fires immediately on the first call of a burst, and that leading call
  returns `fn`'s result synchronously.
- `leading: true` on an isolated call does not fire again on the trailing edge.
- `.cancel()` drops the pending call; a later call starts fresh.
- `.flush()` with nothing pending is a no-op returning the last result.
- `this`-binding is preserved when the wrapper is invoked as an object method.

## Constraints

- No external libraries. Plain modern JS (ESM), `setTimeout`/`clearTimeout`.
- Do not busy-wait. One live timer at a time — reset it, don't stack timers.
- Tests drive time with `vi.useFakeTimers()` / `vi.advanceTimersByTime()`.

## Example

```js
const save = debounce((draft) => api.save(draft), 500)
onInput(() => save(currentDraft)) // one save 500ms after typing stops
window.onbeforeunload = () => save.flush() // don't lose the last edit
```

## What a strong answer looks like

- One timer handle, cleared and reset on each call — never a pile of stacked `setTimeout`s.
- Captures the latest `args` and `this` on every call so the trailing invocation replays the last one.
- `leading` reuses the same timer to define the burst window; clears the pending args after
  the leading fire so a lone call doesn't double-invoke.
- `.flush()` and `.cancel()` both clear the timer; `flush` invokes only when a call is
  actually owed, and `pending()` is the single source of truth for "is something owed".
- Uses a real `function` (not an arrow) internally so `fn.apply(this, args)` forwards the caller's `this`.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/11-debounce-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/11-debounce-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
