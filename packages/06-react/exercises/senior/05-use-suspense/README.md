# 05 — Data Loading with `use()` and Suspense

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: React 19 `use()`, Suspense, promise caching, error boundaries, retry/invalidation

## Statement

You're building the data-loading primitive the rest of the app will sit on. React 19's
`use()` hook unwraps a promise inside render and suspends until it resolves — but it has
a sharp edge: **the promise identity must be stable across renders**, or `use()` throws a
brand-new promise every render and Suspense spins forever. You'll build a small resource
cache that gets this right, plus the Suspense + error-boundary shell around it, including
a working **retry**.

Implement in `src/index.tsx`:

```ts
interface Resource<T> {
  read: () => Promise<T>   // returns a STABLE promise until invalidate()
  invalidate: () => void   // clears the cache; next read() re-runs the loader
}

function createResource<T>(loader: () => Promise<T>): Resource<T>

class ErrorBoundary extends Component<{
  fallback: (error: unknown, retry: () => void) => ReactNode
  children: ReactNode
}> { /* ... */ }

function UserProfile(props: { resource: Resource<User> }): ReactNode
function UserPage(props: { resource: Resource<User> }): ReactNode

interface User { id: string; name: string }
```

## Requirements

1. **`createResource(loader)`** memoizes the promise: the first `read()` calls `loader()`
   and caches the returned promise; every subsequent `read()` returns the **same**
   promise (so `use()` doesn't loop). `invalidate()` drops the cache so the next `read()`
   calls `loader()` again and produces a fresh promise.
2. **`ErrorBoundary`** renders `children` normally; when a descendant throws (including a
   promise rejection surfaced by `use()`), it renders
   `fallback(error, retry)`. `retry()` resets the boundary so it re-renders its children.
3. **`UserProfile`** reads its data with `use(resource.read())` and renders the user's
   `name`. It assumes it's inside a `<Suspense>` — it never renders a spinner itself.
4. **`UserPage`** wires the shell: an `ErrorBoundary` wrapping a `<Suspense>` (fallback:
   an element with `role="status"` and the text `Loading…`) wrapping `UserProfile`.
   Retrying after a failure must trigger a genuine refetch (`loader()` runs again), not
   a replay of the failed promise.
5. Two components reading the **same** resource cause exactly **one** `loader()` call
   (they share the cached promise).

## Edge cases you must handle

- Pending → the Suspense fallback (`role="status"`, `Loading…`) is visible; on resolve it
  is replaced by the content.
- Rejection → the error boundary fallback shows the error message.
- Retry after a failure, with a loader that now succeeds, recovers to the content.
- `invalidate()` followed by `read()` calls `loader()` again (assert call count).
- `read()` is stable between calls and changes only after `invalidate()`.

## Constraints

- React 19 `use()` — no `useEffect`-based fetching, no `useState` data mirroring.
- The resource's cache must not depend on component state or a ref — it has to stay
  stable independent of any component's lifecycle.
- No external libraries.

## Example

```tsx
const resource = createResource(() => fetchUser('42'))

<UserPage resource={resource} />
// → "Loading…" (role=status) → on resolve, the user's name.
// A network error shows the boundary fallback with a "Retry" button;
// clicking it invalidates the cache and refetches.
```

## Run

- `pnpm vitest run packages/06-react/exercises/senior/05-use-suspense` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/senior/05-use-suspense` verifies the reference.
