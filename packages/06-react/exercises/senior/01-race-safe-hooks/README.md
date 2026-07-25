# 01 — Race-Safe Hooks

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: useEffect lifecycle, cleanup, AbortController, race conditions, fake timers

## Statement

Every search box and detail view in your app has the same two problems: it fires a
request per keystroke, and when the user navigates quickly, a slow old response lands
*after* a fast new one and overwrites the screen with stale data. You are going to fix
both, once, in two reusable hooks.

Implement, in `src/index.ts`:

```ts
function useDebouncedValue<T>(value: T, delayMs: number): T

function useAsync<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  deps: unknown[],
): UseAsyncResult<T>

type UseAsyncResult<T> = (
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: unknown }
) & { reload: () => void }
```

`useDebouncedValue` returns the latest value only after it has stopped changing for
`delayMs`. `useAsync` runs `fn` whenever `deps` change and exposes the result as a
discriminated status — and it must be **race-safe**: an older invocation can never
overwrite the state of a newer one, no matter in which order the promises settle.

## Requirements

1. `useDebouncedValue(value, delayMs)` returns `value` **immediately on first render**;
   subsequent changes propagate only after `delayMs` of silence.
2. A value change before the delay elapses **restarts** the timer — intermediate values
   never appear. Changing `delayMs` mid-flight also restarts, using the new delay.
3. The pending timer is cleared on unmount and on every value/delay change (no timer
   leaks — exactly zero pending timers after unmount).
4. `useAsync(fn, deps)` calls `fn` on mount and whenever `deps` change (compared like a
   dependency array). Status starts as `'loading'`, becomes `'success'` with `data`, or
   `'error'` with the rejection reason.
5. **Race safety**: if `deps` change while a previous `fn` call is in flight, the old
   promise's settlement must be ignored — even if it settles *after* the new one.
6. Each invocation receives its own `AbortSignal`. The signal is **aborted** when deps
   change, when `reload()` is called, and on unmount.
7. No state updates after unmount: a promise settling after unmount must not touch
   state or produce warnings.
8. `reload()` is referentially stable, aborts any in-flight call, and re-runs `fn`
   (status returns to `'loading'`).
9. A **synchronous throw** from `fn` becomes the `'error'` state — it must not escape
   the hook.

## Edge cases you must handle

- Old promise resolves *after* the new one → state shows the new result
- Old promise rejects after a newer call succeeded → success state is untouched
- Unmount while a call is in flight → signal aborted, late settlement is a no-op
- `reload()` while already in flight → old signal aborted, only the new result lands
- `fn` throws synchronously (not a rejected promise) → `'error'` state
- Debounce: unmount with a pending timer → timer cleared
- Debounce: `delayMs` changes while a timer is pending → restart with the new delay

## Constraints

- React 19, no external libraries. No `useSyncExternalStore` gymnastics needed.
- `fn` is intentionally **not** in the effect dependencies (callers pass inline
  closures); `deps` is the invalidation contract, like `useEffect`'s array.
- No `setInterval` polling, no `isMounted` module globals.

## Example

```tsx
function UserSearch() {
  const [query, setQuery] = useState('')
  const debounced = useDebouncedValue(query, 300)
  const result = useAsync(
    (signal) => fetchUsers(debounced, signal),
    [debounced],
  )

  // typing "ada" fast → one request for "ada", never "a" or "ad";
  // typing again while loading → old request aborted, its response ignored.
}
```

## Run

- `pnpm vitest run packages/06-react/exercises/senior/01-race-safe-hooks` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/senior/01-race-safe-hooks` verifies the reference.
