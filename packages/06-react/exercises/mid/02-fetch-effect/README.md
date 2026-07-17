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
   fetch is in flight, that fetch's later resolve/reject must not update state. A simple
   per-run "active" flag flipped in the effect's cleanup is enough — you do **not** need
   an `AbortController` here.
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
- No `isMounted` module global and no ref-based bookkeeping — scope the "active" flag to
  each effect run's closure, cleared by that run's cleanup.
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

## What a strong answer looks like

- A **discriminated union** for state, set with one `setState` per transition — `data`
  and `error` can never coexist or go stale against `status`.
- The "ignore late responses" guard is a **closure-scoped flag** flipped in cleanup, not
  a module-level `isMounted` or a ref — each run owns its own flag.
- `refetch` is a `useCallback` that bumps a `reloadId` in the deps array, so refetch,
  deps-change, and mount all flow through the **same** effect body — no duplicated fetch
  logic.
- `fetcher` deliberately excluded from deps, with a comment saying why (the same
  convention `useEffect` itself uses).
- Honest about the limit: this ignores stale responses but does not *cancel* them — an
  `AbortController` is the senior upgrade, called out as such.

## Run

- `pnpm vitest run packages/06-react/exercises/mid/02-fetch-effect` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/02-fetch-effect` verifies the reference.
