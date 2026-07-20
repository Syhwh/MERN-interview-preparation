# 02 — Fetch with Timeout

**Difficulty**: Mid-Senior · **Time box**: 25 min · **Topics**: Promise.race, timers, Error subclasses, cleanup

## Statement

A downstream service occasionally hangs. Waiting forever is not an option, so every
outbound call needs a time budget: if the underlying promise has not settled within
`ms`, fail fast with a distinguishable error and stop waiting.

Implement `withTimeout(promiseOrFn, ms, message?)` and export a `TimeoutError` class.

## Requirements

1. `withTimeout` accepts either a promise or a `() => Promise` factory. If a factory is
   given, call it to obtain the promise.
2. It returns a promise that:
   - resolves/rejects with the underlying settlement if that happens within `ms`;
   - rejects with a `TimeoutError` if `ms` elapses first.
3. `TimeoutError extends Error`, has `name === 'TimeoutError'`, and uses `message` when
   provided (otherwise a sensible default).
4. The timeout timer must be **cleared** on every outcome — including when the underlying
   promise wins — so no timer leaks.
5. An underlying rejection passes through **unchanged** (it is not converted to a
   `TimeoutError`).

## Edge cases you must handle

- Underlying resolves before the timeout → timer cleared, no leaked timer.
- Underlying rejects → that rejection passes through (not a `TimeoutError`).
- Timeout elapses → rejects with a `TimeoutError` (custom message respected).
- An **empty-string** custom message is honored (the default applies only when `message` is
  `undefined` — `??`, not `||`).
- `ms <= 0` → times out on the next tick.
- A plain (non-promise) value — or a factory returning one — is accepted and resolved.
- A late underlying rejection that settles **after** the timeout won is swallowed (no unhandled
  rejection).

## Constraints

- No external libraries. Plain modern JS (ESM).
- Use `Promise.race`; do not busy-wait.
- `vi.useFakeTimers()` drives the tests — no real waiting.

## Example

```js
try {
  const res = await withTimeout(() => fetch('/slow'), 3000, 'slow endpoint timed out')
} catch (err) {
  if (err instanceof TimeoutError) retryWithBackoff()
  else throw err
}
```

## What a strong answer looks like

- `Promise.race` of the underlying promise against a single timeout promise.
- Clears the timer in a `finally` (every path), not only the timeout branch.
- Ships a `TimeoutError` subclass so callers branch on `instanceof`, not message text.
- Knows the race does **not** cancel the loser and can name `AbortSignal` as the real fix.
- Uses `??` for the message default so an empty string is still honored.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/02-fetch-with-timeout` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/02-fetch-with-timeout` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
