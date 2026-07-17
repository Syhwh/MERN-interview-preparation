# Solution notes — Custom Hooks Basics

## Approach

**`useToggle`** wraps a boolean in `useState`. `toggle` is a `useCallback(() =>
setValue(v => !v), [])` — empty deps, so it is stable forever. `setValue` from `useState`
is already stable and already accepts a plain boolean, so it is returned directly as the
explicit setter.

**`useCounter`** derives `min`/`max` (defaulting to `±Infinity`) and builds a single
`clamp` (`useCallback` over `[min, max]`). That one function is used by the lazy
initializer, `inc`, `dec`, and `reset`, so "count stays in `[min, max]`" is enforced at
every mutation point rather than re-derived in four places.

**`useLocalStorage`** reads the stored value once via a **lazy** `useState` initializer
(`readValue` parses JSON, falling back to `initialValue` on a missing key or a parse
error). The setter resolves an optional updater, serializes inside the state updater
(so storage and state move together), and swallows write failures. `storage` defaults to
`window.localStorage` but accepts an injected `Storage`, which is what makes it testable
without a DOM.

## Key decisions & tradeoffs

- **Lazy init over a mount effect.** `useState(() => readValue(...))` reads storage on the
  first render only. An `useEffect` that writes `initialValue` on mount would (a) cause an
  extra render and (b) overwrite an existing stored value — the classic
  `useLocalStorage` bug. Reading lazily and writing only on explicit `setValue` avoids
  both.
- **Serialize inside the updater.** `setValue(prev => { store.setItem(...); return next })`
  keeps the persisted value and the in-memory value in lockstep — there is no window
  where state advanced but storage didn't.
- **Catch reads and writes.** `JSON.parse` on corrupt data and `setItem` under quota both
  throw; a hook that throws during render or on a click is worse than one that falls back.
  Reads fall back to `initialValue`; writes no-op but still update state.
- **Injectable `Storage`.** Passing the storage in (rather than reaching for `window`)
  makes the hook a pure function of its inputs and trivially unit-testable with an
  in-memory fake. Production code just omits the argument.
- **One `clamp`.** Centralizing the bound logic means an out-of-range *initial* value is
  handled by the same code as an out-of-range *increment* — no special case on mount.
- **Stable callbacks with honest deps.** `toggle` has `[]`; `inc`/`dec`/`reset` depend on
  `clamp` (which depends on `min`/`max`); the storage setter depends on `key`/`storage`.
  Nothing claims more stability than it has.

## Complexity

- All three hooks are O(1) per call. `useLocalStorage`'s only I/O is the one lazy read and
  a write per `setValue`.

## What interviewers probe next

- *"Why lazy init instead of an effect syncing state → storage?"* — The effect overwrites
  the stored value with `initialValue` on first mount before the user does anything, and
  adds a render. Lazy read + write-on-change is both correct and cheaper.
- *"How would you sync across two tabs?"* — Listen to the `window` `storage` event and
  update state when another tab writes the same key. That is an effect (a genuine external
  subscription) — a good use of `useEffect`/`useSyncExternalStore`, unlike the mount-sync
  above.
- *"`typeof next === 'function'` — what if `T` is itself a function?"* — Same ambiguity as
  `useState`'s functional updater; the documented contract is that a function argument is
  treated as an updater. Storing functions in localStorage isn't serializable anyway, so
  it's moot here.
- *"Why clamp the initial value?"* — Callers pass config-driven initials that can fall
  outside dynamically-computed bounds; clamping on mount keeps the very first render
  inside the invariant instead of showing an illegal value for one frame.
