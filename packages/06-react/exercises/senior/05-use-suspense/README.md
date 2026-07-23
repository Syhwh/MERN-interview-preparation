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
   an element with `role="status"` and the text `Loading…`) wrapping `UserProfile`. The
   boundary's retry handler calls `resource.invalidate()` **then** the boundary's
   `retry()`, so retrying triggers a genuine refetch, not a replay of the failed promise.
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
- The promise cache lives in the resource closure, **not** in component state or a ref —
  the whole point is that it's stable independent of any component's lifecycle.
- No external libraries.

## Testing note (do this — it's senior test hygiene)

When a promise rejects and the error boundary catches it, React writes the error to
`console.error` (twice, in dev). That's expected noise, not a real failure. Spy on
`console.error` and filter out the boundary messages so the test output stays clean while
still surfacing any *unexpected* errors. The `SOLUTION.md` shows the pattern.

## Example

```tsx
const resource = createResource(() => fetchUser('42'))

<UserPage resource={resource} />
// → "Loading…" (role=status) → on resolve, the user's name.
// A network error shows the boundary fallback with a "Retry" button;
// clicking it invalidates the cache and refetches.
```

## What a senior answer looks like

- The resource is a **closure cache**: one `promise` variable, set on first `read`,
  nulled on `invalidate`. No component state — stability is the entire contract, and it
  must outlive any single render or component.
- Can explain *why* recreating the promise in render breaks `use()`: a new promise is
  always pending on first sight, so React suspends, re-renders, sees another new
  promise, suspends again — an infinite fallback loop.
- `ErrorBoundary` uses `getDerivedStateFromError` for rendering the fallback; `retry`
  is a bound method that clears the error state.
- Retry is `invalidate()` **then** reset — resetting alone would re-`read()` the *same*
  cached (rejected) promise and fail identically; invalidation is what makes retry mean
  something.
- Knows a shared resource yields one loader call, and that this is the seam where you'd
  later add keyed caches, preloading (`read()` before render), or SWR semantics.

## Run

- `pnpm vitest run packages/06-react/exercises/senior/05-use-suspense` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/senior/05-use-suspense` verifies the reference.
