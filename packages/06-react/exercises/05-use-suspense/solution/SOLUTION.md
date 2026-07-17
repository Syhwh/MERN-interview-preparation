# Solution notes — Data Loading with `use()` and Suspense

## Approach

Four small pieces that compose into a Suspense data layer:

1. **`createResource`** is a closure holding one `promise` variable. `read()` lazily
   calls `loader()` on first access and returns the cached promise forever after;
   `invalidate()` sets it back to `null` so the next `read()` runs a fresh load. The
   cache lives in the closure, deliberately outside any component — its stability can't
   depend on a render or a component's lifetime.
2. **`ErrorBoundary`** is a minimal class component: `getDerivedStateFromError` flips it
   into an error state, `render` returns `fallback(error, retry)`, and `retry` is a bound
   method that clears the error state so children re-render.
3. **`UserProfile`** is one line of data logic: `const user = use(resource.read())`. It
   never renders a spinner or handles errors — Suspense and the boundary above it do.
4. **`UserPage`** assembles the shell: `ErrorBoundary` → `Suspense` (fallback
   `role="status"` "Loading…") → `UserProfile`. The boundary's fallback wires a Retry
   button that calls `resource.invalidate()` **then** `retry()`.

## Why the promise must be cached (the core insight)

`use(promise)` suspends while the promise is pending. When it resolves, React re-renders
the suspended tree and calls `use` again — and it must get the **same** promise, now
settled, to read the value out. If `read()` (or a component) created a *new* promise each
render, every render would hand `use` a brand-new pending promise: suspend → re-render →
new promise → suspend, forever. The fallback never goes away. Caching the promise in the
resource closure is the fix, and it's why the cache can't live in `useState`/`useRef`
(those reset or are scoped to a component that may unmount and remount).

## Why retry is `invalidate()` *then* reset

The boundary's `retry()` alone just clears the error state and re-renders the children.
But `UserProfile` would call `resource.read()` and get back the **same cached, rejected**
promise — `use` would throw the same error and the boundary would trip again instantly.
`invalidate()` drops that poisoned promise so the retry's `read()` calls `loader()` afresh
(this time succeeding). Order matters: invalidate first, then reset. That's the whole
reason retry is meaningful rather than a no-op loop.

## Shared resource → one loader call

Because `read()` returns the cached promise, two `UserProfile`s reading the same resource
both suspend on the *same* promise, and `loader()` runs exactly once. This is the seam
where a real app grows a keyed cache (`Map<key, Resource>`), preloading (call `read()` in
an event handler before navigating, so data is in flight before render), or SWR-style
revalidation.

## Test hygiene: suppressing boundary console noise

When `use` throws a rejection and the boundary catches it, React logs the error to
`console.error` — in dev it does so more than once, and via a `%o` object format. That's
expected, not a failure. The tests spy on `console.error` and filter the known boundary
lines (the error message, the `%o` object dumps, "The above error occurred…"), while
still throwing on anything *unexpected* so a genuine error can't hide. Two other details
the tests encode:

- A **suspending component's initial render must be flushed inside an awaited `act`**
  (`await act(async () => { render(...) })`), or React warns and never commits the
  resolved tree. Same for the re-suspension triggered by clicking Retry.
- Rejections are settled inside `act` with an explicit `.catch(() => {})` so the raw
  promise rejection doesn't surface as an unhandled rejection separate from React's path.

## What interviewers probe next

- *"Where would you cache multiple resources by key?"* — A module-level
  `Map<string, Resource<T>>`; `getUser(id)` returns `map.get(id) ?? createResource(...)`.
  Invalidation becomes per-key. Watch for unbounded growth — add an LRU or TTL.
- *"How is this different from `react-query`/SWR?"* — Same shape (cache + invalidate +
  suspense), but those add staleness, background revalidation, dedup windows, retries,
  and garbage collection. This is the 30-line core they're built on.
- *"Why a class for the error boundary?"* — Error boundaries still require a class in
  React 19 (`getDerivedStateFromError`/`componentDidCatch` have no hook equivalent). In
  real code you'd use `react-error-boundary` rather than hand-roll it.
- *"What about SSR / streaming?"* — `use` + Suspense is the primitive React's streaming
  SSR builds on; the resource pattern needs request-scoped caches on the server so one
  user's data never leaks into another's.
