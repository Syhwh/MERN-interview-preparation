# 04 — Custom Hooks Basics

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: custom hooks, useState, useCallback, lazy init, clamping, serialization

## Statement

Three hooks you end up rewriting on every project. Write them once, correctly — stable
callbacks, clamped bounds, lazy initialization, and storage that degrades gracefully
instead of throwing during render.

Implement, in `src/index.ts`:

```ts
function useToggle(initial?: boolean): [boolean, () => void, (value: boolean) => void]

interface CounterOptions { min?: number; max?: number }
interface CounterControls { count: number; inc: () => void; dec: () => void; reset: () => void }
function useCounter(initial?: number, options?: CounterOptions): CounterControls

function useLocalStorage<T>(
  key: string,
  initialValue: T,
  storage?: Storage,
): [T, (value: T | ((prev: T) => T)) => void]
```

## Requirements

1. **`useToggle`** — returns `[value, toggle, setValue]`. `toggle` flips the boolean;
   `setValue` sets it explicitly. `toggle` is **referentially stable** across renders.
2. **`useCounter`** — returns `{ count, inc, dec, reset }`. `count` is always **clamped**
   to `[min, max]` (defaults: `-Infinity` / `+Infinity`). The initial value is clamped on
   mount, and `reset` restores the clamped initial value. `inc`/`dec`/`reset` step by 1
   and never leave the range.
3. **`useLocalStorage`** — returns `[value, setValue]`.
   - **Lazy init**: reads the existing value from storage on first render only
     (JSON-parsed).
   - Falls back to `initialValue` when the key is missing **or** the stored JSON is
     corrupt — never throws during render.
   - `setValue` accepts a value **or** an updater `(prev) => next`, writes the
     JSON-serialized result to storage, and updates state.
   - `storage` defaults to `window.localStorage`; an injected `Storage` is used verbatim
     (this is what makes it testable without a DOM).

## Edge cases you must handle

- `useCounter` clamps at both bounds and clamps an out-of-range initial value on mount.
- `useLocalStorage` with a missing key uses `initialValue`.
- `useLocalStorage` reading corrupt JSON returns `initialValue` instead of throwing.
- A write failure (quota, disabled storage) must not crash — state still updates.

## Constraints

- React 19 + TypeScript. No external hook libraries.
- Callbacks that don't need to change identity are wrapped in `useCallback` — no new
  function per render where stability is part of the contract.
- `useLocalStorage`'s first read is a **lazy** `useState` initializer, not an effect that
  writes back on mount (which would clobber existing values and cause an extra render).

## Example

```ts
const [open, toggleOpen] = useToggle()
const { count, inc } = useCounter(0, { min: 0, max: 10 })
const [name, setName] = useLocalStorage('name', 'anon')
setName((prev) => prev.toUpperCase()) // updater form, persisted as JSON
```

## What a strong answer looks like

- **Lazy init, not an effect** — `useState(() => readValue(...))` reads storage once;
  no `useEffect` that writes on mount and overwrites what was already there.
- **Clamp in one place** — a single `clamp` used by init, `inc`, `dec`, and `reset`, so
  the invariant "count is always in range" holds at every entry point.
- **Updater support** in `useLocalStorage`'s setter, mirroring `useState`'s
  `value | (prev) => next` contract — and serialization happens inside the state updater
  so storage and state can't drift.
- **Graceful degradation** — corrupt reads and failed writes are caught and fall back;
  the hook never throws during render.
- **Injectable storage** — the `Storage` parameter makes the hook unit-testable with a
  fake and keeps `window` out of the hard dependency.
- Stable callbacks via `useCallback` with honest dependency arrays (`clamp` depends on
  `min`/`max`; the setter on `key`/`storage`).

## Run

- `pnpm vitest run packages/06-react/exercises/mid/04-custom-hooks-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/04-custom-hooks-basics` verifies the reference.
