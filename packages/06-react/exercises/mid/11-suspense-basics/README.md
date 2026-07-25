# 11 — Suspense Basics

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: Suspense, the suspend-throw protocol, React 19 `use()`, error boundaries

**Feeds**: `senior/05-use-suspense` — senior adds keyed caches, nested boundaries, and retry.

## Statement

Suspense turns "is it loaded yet?" from an `if` in every component into a rendering
protocol. A component that needs async data just *reads* it; if the data isn't there
yet, the read **throws the pending promise**, React catches it, and the nearest
`<Suspense>` shows its fallback. When the promise settles, React re-renders: a
fulfilled promise means the read now returns the value; a rejected one means the read
throws the error, which sails past `<Suspense>` (it only catches thenables) into the
nearest error boundary. React 19's `use()` hook formalizes exactly this protocol —
here you build it by hand once, so it stops being magic.

Implement in `src/index.tsx`:

```ts
interface Resource<T> {
  promise: Promise<T>   // the wrapped promise, identity stable
  read: () => T         // pending → throws promise · fulfilled → returns value · rejected → throws reason
}

function makeResource<T>(promise: Promise<T>): Resource<T>

function UserCard(props: { resource: Resource<User> }): ReactNode
function UserSection(props: { resource: Resource<User> }): ReactNode

interface User { id: string; name: string }
```

An `ErrorBoundary` class is **given** in the stub — wiring one up is today's job;
writing one (with retry/reset) is `senior/05`'s.

## Requirements

1. **`makeResource(promise)`** subscribes to the promise **once**, at creation, and
   mirrors its outcome into synchronous state. `read()` is then pure lookup: while
   pending it throws the promise; once fulfilled it returns the value; once rejected
   it throws the rejection reason. `read()` never creates a promise and never attaches
   a new listener — render may call it any number of times.
2. **`UserCard`** reads the resource and renders the user's `name`. It never renders
   a spinner itself — suspension is the enclosing `<Suspense>`'s problem. Calling
   `resource.read()` or `use(resource.promise)` are both acceptable: the tests pin
   what renders, not the mechanism.
3. **`UserSection`** composes the shell, outside-in: the given `ErrorBoundary`
   (fallback: an element with `role="alert"` containing the error's message) wrapping
   `<Suspense>` (fallback: an element with `role="status"` and the text `Loading…`)
   wrapping `UserCard`.
4. **A settled resource is a cache.** Because the outcome lives in the resource — not
   in any component's state — a later mount of `UserSection` with an already-resolved
   resource commits in a single synchronous render: no fallback flash, no refetch.
   This is *why* the fallback shows on first read but never again after resolution.

## Edge cases you must handle

- `read()` while pending throws a **thenable** (the suspend signal), not an `Error`.
- `read()` after rejection throws the rejection **reason itself** (so the boundary
  receives the original error), and does so on every subsequent call.
- Pending → the `role="status"` fallback is visible and the data is not; on resolve
  the data replaces the fallback.
- Rejection → the `role="alert"` boundary fallback shows the error message; the
  loading fallback is gone.
- Second mount of a settled resource renders synchronously — the promise factory ran
  exactly once.

## Constraints

- React 19 + TypeScript. No `useEffect` fetching, no `useState` data mirroring — the
  resource, not a component, owns the async state.
- Do not modify the given `ErrorBoundary`.
- No external libraries.

## Example

```tsx
const resource = makeResource(fetchUser('42'))

<UserSection resource={resource} />
// → "Loading…" (role=status) → on resolve, the user's name.
// If fetchUser rejects → role=alert with the error message.

// Later, elsewhere — same resource, already resolved:
<UserSection resource={resource} />
// → the name immediately, no Loading… flash, no second fetch.
```

## Run

- `pnpm vitest run packages/06-react/exercises/mid/11-suspense-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/11-suspense-basics` verifies the reference.
