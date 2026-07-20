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

## Edge cases you must handle

- Two concurrent same-key calls → `fn` invoked once, both get the same promise.
- Sequential calls (after settle) → `fn` re-invoked.
- A rejection is not cached → the next call retries (`fn` called again).
- Different keys → independent invocations.
- A synchronous throw in `fn` still clears the entry (next call retries).

## Defined behavior (pinned)

These previously-underspecified cases are part of the contract and are tested:

- **Falsy keys** (`0`, `''`, `null`) are valid, distinct keys — the map hit is decided by
  the presence of an in-flight promise, never by the truthiness of the key.
- A **no-argument call** dedupes on an `undefined` key.
- `keyFn` receives **all** arguments, not just the first.
- A call issued **after settle** returns a **fresh promise identity** (the window closed).
- Each independent burst collapses on its own — exactly **one `fn` call per burst**.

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

## What a strong answer looks like

- A `Map` of key → in-flight promise; return the existing promise on a hit.
- Clears the entry on **settle (both outcomes)** so rejections aren't cached — consciously
  the opposite policy from a result cache.
- Normalizes synchronous throws into rejections (async IIFE or `Promise.resolve`) so the
  clear path is uniform.
- Guards the clear with an identity check so a late old settle can't evict a newer entry.
- Can articulate how this differs from `memoize` (in-flight sharing vs cached results).

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/07-dedupe-inflight` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/07-dedupe-inflight` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
