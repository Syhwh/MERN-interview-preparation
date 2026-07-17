# Solution notes — Fix the Re-rendering List

This is a debugging/optimization exercise, not a from-scratch build. The starting
`src/` works and passes every behavior test; the job is to stop the pathological
re-rendering while keeping behavior byte-for-byte identical. Each fix maps to one of the
five planted sins.

## The five fixes

1. **`React.memo(Row)`** (sin #1). A plain component re-renders every time its parent
   does. Wrapping `Row` in `memo` opts it into a shallow prop comparison — but that
   comparison only *helps* if the props are actually stable, which is what fixes 2 and 5
   guarantee. `memo` alone on the original code would have changed nothing.

2. **Stable prop identities** (sin #2). The handler moved to `useCallback(…, [onSelect])`
   and the `style` object to a module-level `ROW_STYLE` constant. Now `onItemClick` and
   `style` keep one identity across renders, so `memo`'s shallow compare sees equal
   props and bails out. This is the crux: `React.memo` is only as good as the stability
   of what you pass it.

3. **`useMemo` for the filtered list** (sin #3). The expensive `slowMatch` filter now
   runs only when `[items, query]` change, instead of on every keystroke *and* every
   unrelated re-render (e.g. a selection toggle). Without it, selecting a row re-filters
   all 500 items for nothing.

4. **`key={item.id}`** (sin #4). Index keys tie a row's React identity to its *position*.
   When the list is filtered or reordered, position→item mapping shifts, so React reuses
   the wrong instances: it re-renders rows that didn't change and — worse — leaves any
   per-row state (an open menu, a focused input, an uncommitted edit) attached to the
   wrong item. `id` keys let React match rows across reorders and simply move DOM nodes.

5. **Memoized context value** (sin #5). The provider handed out a fresh `{ showBullet }`
   object every render. **`React.memo` does not stop re-renders triggered by a context
   value change** — every consumer re-renders when the provider's value identity changes,
   memo or not. `useMemo(() => ({ showBullet: true }), [])` gives it a stable identity so
   consuming rows aren't dragged along on unrelated parent renders.

## Why selection is kept OUT of context

The tempting "clean" design puts the selection `Set` in context so rows read their own
state. That reintroduces the sin #5 failure mode with teeth: any selection change gives
the context value a new identity, re-rendering **every** row — exactly what requirement 2
forbids. Instead, selection stays as local state in `FilterableList` and each row
receives a **per-row boolean** `selected={selectedIds.has(id)}`. Toggling one row changes
exactly one row's boolean, so `memo` re-renders only that row. Context carries only the
truly-static config.

## Why index keys are a *correctness* bug, not just perf

Interviewers push on this: "it's only slower, right?" No. With index keys, `React`
identifies row 3 as "the 4th child". Reorder the list and the 4th child is now a
different item, but React keeps the old component instance and its state, then patches
new props over it. Uncommitted local state (edit-in-progress, controlled input cursor,
animation) belongs to the wrong row now. Stable `id` keys are a correctness requirement
that happens to also be faster.

## Verifying the fix (test hygiene)

The perf tests observe only the public `onRowRender(id)` callback — they never reach
into React internals. Note the reorder test passes a **stable** `onSelect` reference:
`onItemClick` depends on `onSelect` via `useCallback`, so a fresh inline `onSelect` on
rerender would (correctly!) invalidate every row. That's not a component bug — it's the
caller's responsibility to pass stable callbacks, and the test models a well-behaved
caller. Worth saying out loud: memoization is a *contract* between component and caller,
not a unilateral guarantee.

## What interviewers probe next

- *"When is `React.memo` the wrong tool?"* — For components that almost always receive
  new props anyway (the compare cost is pure overhead), or where the real win is fewer
  *elements* (virtualization) rather than fewer renders. Profile first.
- *"How would you handle 50,000 rows?"* — Windowing/virtualization
  (`react-window`/`react-virtual`): render only the visible slice. Memoization keeps the
  rendered rows cheap; virtualization keeps the *count* bounded.
- *"Could `useMemo` on the filter ever hurt?"* — For a trivial `includes` on a short
  list, the memo bookkeeping can cost more than it saves. It's justified here because the
  comparator is expensive and the list is large — memoize deliberately, not reflexively.
- *"Why not `useTransition` for the filter?"* — Complementary: it keeps typing responsive
  by rendering the filtered list at low priority, but it doesn't reduce the *number* of
  row renders. You'd combine it with these fixes, not substitute it.
