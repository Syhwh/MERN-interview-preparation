# 02 — Fetch in an Effect

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: useEffect, effect cleanup, async state, discriminated unions

## Statement

Every list and detail screen needs the same thing: kick off a fetch, show a spinner,
then show data or an error — and re-fetch when the inputs change or the user hits retry.
Write the reusable hook so no screen has to hand-roll it (and hand-roll the stale-response
bug along with it).

Implement, in `src/index.ts`:

```ts
type DataState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: unknown }

type UseDataResult<T> = DataState<T> & { refetch: () => void }

function useData<T>(fetcher: () => Promise<T>, deps: unknown[]): UseDataResult<T>
```

`useData` runs `fetcher` on mount and whenever `deps` change, exposes the result as a
discriminated status, and gives back a stable `refetch()`. The one subtlety it must get
right: a response that arrives **after** its run is obsolete (deps changed, or the
component unmounted) must be **ignored**.

## Requirements

1. State starts as `{ status: 'loading' }`. On resolve it becomes
   `{ status: 'success', data }`; on reject, `{ status: 'error', error }` carrying the
   rejection reason.
2. The hook calls `fetcher` on mount and again whenever `deps` change (compared like a
   `useEffect` dependency array). A new run resets status to `'loading'`.
3. `refetch()` re-runs `fetcher` (status returns to `'loading'`) and is **referentially
   stable** across renders.
4. **Ignore stale settlements.** If `deps` change (or the component unmounts) while a
   fetch is in flight, that fetch's later resolve/reject must not update state. You do
   **not** need an `AbortController` here.
5. No state updates after unmount (and therefore no "can't update state on an unmounted
   component" warning in the console).

## Edge cases you must handle

- Component unmounts while the fetch is in flight → the late settlement is a no-op, no
  console warning.
- Deps change while the old fetch is in flight → the old response is dropped even if it
  arrives after the new one resolved.
- A stale **rejection** must not overwrite a newer success.

## Constraints

- React 19 + TypeScript. No data-fetching libraries, no `AbortController` required.
- No `isMounted` module global and no ref-based bookkeeping.
- `fetcher` is intentionally not in the effect deps (callers pass inline closures);
  `deps` is the invalidation contract, like `useEffect`'s array.

## Example

```tsx
function UserCard({ id }: { id: string }) {
  const state = useData(() => fetchUser(id), [id])
  if (state.status === 'loading') return <Spinner />
  if (state.status === 'error') return <Error onRetry={state.refetch} />
  return <Profile user={state.data} />
}
```

## Run

- `pnpm vitest run packages/06-react/exercises/mid/02-fetch-effect` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/02-fetch-effect` verifies the reference.
