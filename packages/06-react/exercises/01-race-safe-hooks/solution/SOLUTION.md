# Solution notes — Race-Safe Hooks

## Approach

**`useDebouncedValue`** is deliberately tiny: mirror the incoming value into state
behind a `setTimeout`, and let the effect's cleanup do all the work. Because the
effect depends on `[value, delayMs]`, *any* change clears the previous timer and
schedules a fresh one — restart-on-change and restart-on-delay-change are the same
mechanism, not two features. The initial value comes straight from `useState(value)`,
so the first render is synchronous and correct.

**`useAsync`** hangs everything off one effect. Each effect run creates:

- its own `AbortController`, and
- its own `cancelled` flag, captured in the run's closure.

The cleanup flips the flag and aborts the controller. Since deps change, `reload()`
(a `runId` state bump in the deps array), and unmount all trigger the same cleanup,
there is exactly one cancellation code path. Race safety falls out of closure scoping:
a stale run's `.then` continuation checks *its own* `cancelled` flag, so it can never
write state after a newer run has started — regardless of settlement order.

`await fn(controller.signal)` inside `try/catch` makes synchronous throws and promise
rejections indistinguishable to the state machine — both land on
`{ status: 'error', error }`.

## Key decisions & tradeoffs

- **Closure flag vs. `useRef` bookkeeping**: a `latestRunId` ref works too, but the
  per-run closure is strictly simpler — there is no shared mutable cell to reason
  about, and unmount safety comes for free. Refs become necessary only when something
  *outside* the effect must observe in-flight state.
- **`reload` as a state bump** (`setRunId(n => n + 1)` in a stable `useCallback`)
  instead of an imperative re-invoke function: re-running the effect *is* the reload,
  so abort/ignore/invoke logic isn't duplicated, and `reload` stays referentially
  stable forever.
- **One `setState` per transition with a discriminated union**: `data`, `error`, and
  `status` can never disagree, and consumers get exhaustive narrowing. Three separate
  `useState`s is the classic source of `status === 'success'` with stale `error`.
- **`cancelled` flag *and* abort**: aborting the signal lets well-behaved `fn`s stop
  work early (fetch cancellation), but the hook must not rely on it — an `fn` that
  ignores its signal still resolves, and only the flag stops that write. Belt and
  suspenders, each covering a different contract.
- **`fn` excluded from deps** (documented): callers pass inline closures; putting `fn`
  in deps would re-run every render. `deps` is the invalidation contract, exactly like
  `useEffect`. The tradeoff is the standard stale-closure caveat: `fn` sees the values
  from the render that triggered the run.
- Previously-loaded `data` is dropped on reload (state returns to `'loading'`). A
  `keepPreviousData` variant is a natural extension, not the default.

## Complexity

- Both hooks are O(1) per render and per settlement; no timers or controllers leak
  (every `setTimeout`/`AbortController` is owned and disposed by exactly one effect run).

## What interviewers probe next

- *"Why not check `controller.signal.aborted` instead of a `cancelled` flag?"* — It
  works and removes the extra variable; the flag just decouples "this run is obsolete"
  from "the consumer honored cancellation". Either is acceptable if scoped per run.
- *"What happens in React StrictMode?"* — The effect runs, cleans up, and runs again on
  mount: two invocations, the first aborted. Correct but doubles requests in dev;
  that's the accepted behavior for effect-driven fetching (and one reason to reach for
  a cache/library in production).
- *"How would you add `keepPreviousData` for pagination UIs?"* — On a new run, instead
  of `{ status: 'loading' }`, set a state that retains the last `data` (e.g. add an
  `isFetching` flag or a `previousData` field). The union grows one variant; the race
  logic is unchanged.
- *"Why does the debounce hook not need a ref for the timer id?"* — The id is only
  needed by the cleanup of the same effect run that created it; the closure already
  carries it. A ref would be scope leakage.
