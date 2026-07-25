# 07 — Dedupe In-Flight Requests

**Difficulty**: Mid-Senior · **Time box**: 25 min · **Topics**: promise sharing, Map, cache lifetime, race conditions

## Statement

When ten components mount at once and each asks for `getUser(1)`, you don't want ten
identical network calls in flight. You want the first to start the work and the other
nine to piggyback on the same promise. The moment it settles, the sharing window closes
— a later call should make a fresh request.

Implement `singleFlight(fn, keyFn?)`.

## Requirements

1. `singleFlight(fn)` returns a wrapped function with the same call signature.
2. Concurrent calls that map to the **same key** share a single in-flight promise —
   `fn` is invoked exactly once for that burst.
3. Once the shared promise **settles**, its entry is cleared, so the next call re-invokes
   `fn`.
4. Rejections are **not cached**: if the shared promise rejects, the next call retries.
5. The key defaults to the first argument; an optional `keyFn(...args)` overrides it.
6. Different keys are independent (run concurrently).

## Defined behavior (pinned)

These previously-underspecified cases are part of the contract and are tested:

- **Falsy keys** (`0`, `''`, `null`) are valid, distinct keys.

## Constraints

- No external libraries. Plain modern JS (ESM).
- This is **not** a result cache — it collapses concurrent duplicate work only; settled
  results are forgotten.
- `vi.useFakeTimers()` drives the tests.

## Example

```js
const getUser = singleFlight((id) => fetch(`/users/${id}`).then((r) => r.json()))
const [a, b] = await Promise.all([getUser(1), getUser(1)]) // one network call
// ...later:
await getUser(1) // fresh call — the in-flight window has closed
```

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/07-dedupe-inflight` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/07-dedupe-inflight` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
