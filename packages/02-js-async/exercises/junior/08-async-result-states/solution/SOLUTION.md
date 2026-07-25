# Solution — Async result states

## Approach

Represent the operation as one tagged object with a `status` discriminant, and give each
state exactly the fields it needs:

- `loading()` returns `{ status: 'loading' }`.
- `load(fetcher)` awaits `fetcher()` inside a `try/catch`. Success returns
  `{ status: 'success', data }`; any failure returns `{ status: 'error', error }` with the
  original reason. Because `fetcher()` is *called* inside the `try`, a synchronous throw is
  caught too, so `load` truly never throws.
- `isSuccess`/`isError` are one-line `status` checks. In TypeScript they're typed as
  `result is { status: 'success'; data: T }` (and the error equivalent), so the compiler
  narrows `result` inside an `if` and `r.data` / `r.error` become accessible.

## Key decisions & tradeoffs

- **Tagged union over loose fields.** `{ data, error, isLoading }` can encode nonsense —
  data present *and* an error, loading true *and* data set. A single `status`-tagged object
  makes those states unrepresentable, which is the whole point.
- **`load` swallows the throw on purpose.** The caller's control flow is a `switch` on
  `status`, not a `try/catch`. Turning the exception into a value is what lets the UI render
  a clean error state.
- **Keep the original error.** Reducing it to `.message` throws away the stack and type a
  caller might branch on.

## Complexity

Constant work beyond awaiting the fetcher. No allocations beyond the small state object.

## What interviewers probe next

- **"How does this scale to React?"** This is exactly the shape `useReducer`/`useState` hold,
  and what libraries like React Query expose — `status: 'loading' | 'success' | 'error'`.
- **"Where does the loading state actually get used?"** A caller sets `loading()` before
  awaiting `load(...)`, then replaces it with the resolved state — the mid/senior race-safe
  hooks exercise builds on exactly this.
- **"Why type guards instead of just checking `.status` inline?"** In TypeScript the guard's
  `result is …` return narrows the union, so `r.data` is only reachable after `isSuccess(r)` —
  the compiler enforces that you checked.
