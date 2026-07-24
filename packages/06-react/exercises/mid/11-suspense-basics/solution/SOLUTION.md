# Solution — 11 Suspense Basics

## Approach

`makeResource` attaches **one** `promise.then(onFulfilled, onRejected)` at creation
and mirrors the outcome into three closure variables: `status`, `value`, `reason`.
`read()` is then a synchronous three-way branch:

- `pending` → `throw promise` — React catches the thenable and suspends to the
  nearest `<Suspense>` fallback, subscribing to the promise so it knows when to
  re-render.
- `rejected` → `throw reason` — a non-thenable throw passes through `<Suspense>`
  and is caught by the nearest error boundary via `getDerivedStateFromError`.
- `fulfilled` → `return value`.

`UserCard` just calls `resource.read()` and renders the name — it contains zero
loading logic, which is the whole point of the protocol. `UserSection` layers the
shell outside-in: `ErrorBoundary` → `Suspense` → `UserCard`.

## Key decisions & tradeoffs

- **Subscribe once, in the factory — never in `read()`.** Render can call `read()`
  many times (React retries the render after suspension). If `read()` attached a
  `.then` per call you'd leak listeners; if it *created* a promise per call, the
  identity would change every render and Suspense would spin forever — the exact
  bug `senior/05`'s stable-promise cache exists to prevent.
- **State lives in the closure, not in React.** A settled resource answers
  synchronously on any later mount, so the second mount commits in one render pass
  with no fallback flash. Component state couldn't do this — it dies with the
  component.
- **Throw the original rejection reason,** not a wrapper. The boundary's fallback
  then shows the real `error.message`, and `read()` stays repeatable (every call
  after rejection throws the same reason).
- **Boundary outside `Suspense`, not inside.** `<Suspense>` catches only thenables;
  errors must travel one level further out. Inverting the order still compiles but
  puts the loading fallback *outside* the error handling, so a rejection during the
  initial load would unmount the boundary's subtree mid-flight.
- **`read()` vs `use(resource.promise)`:** both render identically here. `use()` is
  the production choice (it integrates with transitions and doesn't rely on the
  legacy throw protocol), but writing `read()` once demystifies what `use()` does:
  it is this exact pending/fulfilled/rejected branch, formalized.

## Complexity

`read()` is O(1); `makeResource` attaches one listener per resource. No per-render
allocation, no listener growth across React's render retries.

## What interviewers probe next

- *Why does the fallback show on the first read but not after resolution?* The
  first read finds `status === 'pending'` and throws; once settled, the closure
  answers synchronously, so no render ever suspends again for this resource.
- *What breaks if `UserCard` does `use(fetchUser(id))` inline?* A new promise every
  render — each suspension resumes into a render that creates another pending
  promise. Promise identity must be stable across renders; that's what the resource
  (and senior/05's keyed cache) provides.
- *Why must the rejection be re-thrown synchronously instead of letting the promise
  reject "naturally"?* By the time React re-renders, the promise has already
  rejected; the only way render can communicate the failure is to throw the reason
  during the read so the boundary catches it.
- *How would you refetch after a failure?* This resource is single-shot by design.
  Recovery needs cache invalidation plus a boundary reset — that retry flow is
  `senior/05-use-suspense`.
