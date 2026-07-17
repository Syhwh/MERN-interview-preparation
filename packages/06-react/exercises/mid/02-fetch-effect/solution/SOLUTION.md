# Solution notes — Fetch in an Effect

## Approach

One effect does all the work. It runs on mount and re-runs whenever `[...deps, reloadId]`
changes. Each run:

1. sets `{ status: 'loading' }`,
2. calls `fetcher()` and, on settlement, writes `success`/`error`,
3. returns a cleanup that flips a closure-local `active` flag to `false`.

Every state write is guarded by `if (active)`. When deps change, `refetch` fires, or the
component unmounts, React runs the previous effect's cleanup first, so its `active`
becomes `false` before any late promise settles. The stale run's `.then`/`.catch` then
see `active === false` and do nothing. That single flag is the entire "ignore obsolete
responses" mechanism.

`refetch` is a `useCallback` that bumps `reloadId`. Because `reloadId` is in the effect's
dependency array, a refetch is just another invalidation — mount, deps change, and
refetch all run the same effect body, so there is exactly one place that fetches.

## Key decisions & tradeoffs

- **Closure flag over `isMounted` ref/global.** A per-run flag captured in the effect's
  closure is scoped exactly to that run. A shared `isMounted` ref only distinguishes
  mounted-vs-not, so it cannot tell a *stale but still-mounted* run from the current one
  — it fails the "deps changed mid-flight" case. The closure flag handles both.
- **`reloadId` bump for refetch.** Re-running the effect *is* the refetch, so there is no
  duplicated fetch-and-set logic and `refetch` stays referentially stable forever
  (empty `useCallback` deps).
- **Discriminated union, one `setState` per transition.** `data` and `error` are attached
  to the status that owns them, so consumers get exhaustive narrowing and the three can
  never disagree.
- **Ignore, not abort.** This is the deliberate mid-level scope: the stale response is
  dropped, but the in-flight request keeps running to completion. The senior upgrade is
  to thread an `AbortController` through `fetcher` so the network call is actually
  cancelled — same effect shape, one more object.
- **`fetcher` excluded from deps.** Callers pass inline closures that change identity
  every render; depending on `fetcher` would refetch on every render. `deps` is the
  explicit invalidation contract, exactly like `useEffect`.

## Complexity

- O(1) per render and per settlement. Nothing accumulates; each effect run owns and
  disposes its own flag.

## What interviewers probe next

- *"How is this different from a race-safe `useAsync` with AbortController?"* — This
  *ignores* stale responses (correct UI); it does not *cancel* them (wasted network,
  no early bail). Add an `AbortController` per run, pass `signal` into `fetcher`, and
  abort in cleanup to get cancellation. The state-guarding logic is unchanged.
- *"Why does it re-fetch twice in React StrictMode dev?"* — The effect mounts, cleans up,
  and mounts again; the first run's `active` is flipped so only the second result lands.
  Correct, but double requests in dev — an argument for a caching layer in production.
- *"How would you keep the old data visible while refetching (pagination)?"* — Add a
  variant like `{ status: 'success'; data; isRefetching: true }` instead of dropping to
  `loading`. The union grows; the guard logic stays.
- *"What if `deps` is an object/array literal?"* — Same footgun as `useEffect`: it
  changes identity each render and refetches forever. Callers must pass primitives or
  memoize, just like any dependency array.
