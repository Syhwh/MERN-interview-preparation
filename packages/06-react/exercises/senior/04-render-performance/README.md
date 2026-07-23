# 04 — Fix the Re-rendering List (Performance)

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: React.memo, useMemo, useCallback, referential stability, context, reconciliation keys, render profiling

## ⚠️ This exercise has a DIFFERENT format

Unlike every other exercise, **`src/index.tsx` is already implemented and works.** It is
not a stub — it renders correctly and the behavior tests pass against it as-is. The
problem is that it re-renders pathologically: typing one character re-renders all 500
rows, selecting one row re-renders all 500, and reordering the list throws away every
row's identity.

**Your job is to make it fast without changing what it does.** The behavior tests must
**stay green**; the performance tests currently **fail** and must **become green**.

- `src/index.tsx` — the slow implementation you are fixing (edit this).
- `solution/index.tsx` — the reference fixed version (interviewers verify against it).
- Run your work with `pnpm vitest run packages/06-react/exercises/senior/04-render-performance`.
  The `behavior` describe should already pass; make the `performance` describe pass too.

Do not touch the tests, and do not change the component's public props or its visible
output — only its rendering strategy.

## The component

```tsx
interface Item {
  id: string
  label: string
}

interface FilterableListProps {
  items: Item[]                 // up to 500 items
  onSelect: (id: string) => void
  onRowRender?: (id: string) => void  // instrumentation hook — see below
}

function FilterableList(props: FilterableListProps): ReactNode
```

It renders a filter `<input>` (accessible name `"Filter"`), a `<ul>` of rows (one
`Row` per matching item), and a `<footer>` reading `"{n} selected"`. Filtering is a
case-insensitive substring match on `label`. Clicking a row toggles its selection
(`aria-pressed`), calls `onSelect(id)`, and updates the footer count.

## The instrumentation contract

`onRowRender(id)` is **part of the component's public contract**, not a test hack: every
`Row` calls `props.onRowRender?.(id)` on every render. Tests count renders through it, so
the perf assertions never reach into React internals — they only observe this callback.
Keep the call; keep passing it to every row.

## Requirements (the fixes)

1. **Typing into the filter re-renders only rows whose visibility changed.** If a
   keystroke leaves the visible set unchanged, **zero** rows re-render.
2. **Selecting a row re-renders at most that row** (and any row whose selection actually
   changed) — not the whole list.
3. **Reordering `items` (same ids, new order) re-renders zero rows** — row identity is
   preserved by `id`, so React moves nodes instead of rebuilding them.

## The five sins currently in `src/` (find and fix each)

1. `Row` is not memoized, so it re-renders whenever the parent does.
2. The parent recreates the row click handler **and** a `style` object on every render,
   so even a memoized `Row` would see "new" props each time.
3. The filtered list is computed inline in render with an artificially expensive
   comparator — recomputed on every keystroke *and* every unrelated re-render, with no
   `useMemo`.
4. Rows are keyed by **array index**, so filtering/reordering reassigns identities and
   forces remounts (and would corrupt per-row state).
5. A context provides a value object that is **recreated every render**, forcing every
   consuming `Row` to re-render regardless of `React.memo`.

## Render-count budget (what the perf tests enforce)

- Initial mount: each visible row renders once.
- Keystroke that doesn't change the visible set: **0** row renders.
- Toggling one row's selection: **1** row render (the toggled row only).
- Reordering items with the same ids: **0** row renders.

## Constraints

- Don't change the public props, the DOM structure, or the visible behavior.
- Don't delete the `onRowRender` call.
- No external libraries. Selection state stays in `FilterableList`.

## What a senior answer looks like

- `React.memo(Row)` with the default shallow comparison made *correct* by giving every
  prop a stable identity (`useCallback` for the handler, a module-level or memoized
  `style`, a per-row boolean `selected` instead of passing the whole selection set)
- `useMemo` for the filtered list, keyed on `[items, query]`
- Keys are `item.id`, and the answer can explain how index keys corrupt per-row state,
  not just performance
- The context value is memoized (`useMemo`/`useCallback`) — or the changing part
  (selection) is kept **out** of context and passed as a per-row boolean, so a selection
  change doesn't invalidate every consumer
- Understands that `React.memo` does **not** stop re-renders caused by a context value
  change — that's why sin #5 matters even after memoizing `Row`

## Run

- `pnpm vitest run packages/06-react/exercises/senior/04-render-performance` — behavior should
  pass immediately; make performance pass too.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/senior/04-render-performance`
  verifies the reference (all green).
