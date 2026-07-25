# 08 — Async result states

**Difficulty**: junior · **Time box**: 20 min · **Topics**: modelling loading/success/error, tagged states, type guards

**Feeds**: `mid/02-fetch-with-timeout` (real fetch with timeout, loading/error/cleanup).

## Statement

Async data has more than one state, and juggling `data`, `error`, and `isLoading` as three
loose variables invites bugs (error set *and* data set? loading true *and* data present?).
Model the states **explicitly** as one tagged object so illegal combinations can't happen.
Implement in `src/index.js` (or delete `// @unsolved` from `src/index.ts` for TypeScript,
where the states are a discriminated union and the guards narrow it).

## Requirements

- **`loading()`** → `{ status: 'loading' }`.
- **`load(fetcher)`** → run `fetcher()` and **never throw**: a resolved value becomes
  `{ status: 'success', data }`; a rejection (or a synchronous throw) becomes
  `{ status: 'error', error }` carrying the **original** reason.
- **`isSuccess(result)`** → `true` only when `result.status === 'success'`.
- **`isError(result)`** → `true` only when `result.status === 'error'`.

## Constraints

- `load` must catch failures and return a state — it never rejects or throws.
- Preserve the original error object; don't wrap or stringify it.
- Plain modern JS (ESM), no external libraries.

## Example

```js
loading()                                         // → { status: 'loading' }

await load(() => Promise.resolve({ id: 1 }))       // → { status: 'success', data: { id: 1 } }
await load(() => Promise.reject(new Error('x')))   // → { status: 'error', error: Error('x') }

const r = await load(fetchUser)
if (isSuccess(r)) render(r.data)                   // r.data is available here
else if (isError(r)) showError(r.error)            // r.error is available here
```

## What NOT to do

- Don't let `load` throw or reject — the caller should switch on `result.status`, never wrap
  the call in its own try/catch.
- Don't return three separate booleans/values (`{ data, error, isLoading }`) — that's the
  loose shape this exercise replaces, because it can represent impossible combinations.
- Don't replace the error with its `.message` — keep the original object for the caller.

<details>
<summary>Hint 1 — the state shape</summary>

Each state is one object with a `status` tag: `{ status: 'loading' }`,
`{ status: 'success', data }`, `{ status: 'error', error }`. Only one is ever true at a time.
</details>

<details>
<summary>Hint 2 — load never throws</summary>

`try { const data = await fetcher(); return { status: 'success', data } } catch (error) {
return { status: 'error', error } }`. Calling `fetcher()` inside the `try` also catches a
synchronous throw.
</details>

<details>
<summary>Hint 3 — the guards</summary>

Each guard is a one-line `result.status === '…'` check. In TypeScript, typing the return as
`result is { status: 'success'; data: T }` makes the compiler narrow inside an `if`.
</details>

## Run

- `pnpm vitest run packages/02-js-async/exercises/junior/08-async-result-states` — your work.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/junior/08-async-result-states`.

## Solve in JavaScript or TypeScript

Delete the `// @unsolved` line from the file you pick (`src/index.js` or `src/index.ts`).
See CONVENTIONS.md.
