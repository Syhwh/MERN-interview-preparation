# Solution notes — List CRUD with Filters

## Approach

State is five small pieces: `todos` (the data), `filter` (the active tab), `draft` (the
add-input value), and an edit buffer of `editingId` + `editingText`. The visible list is
**derived** each render:

```ts
const visible = todos.filter((t) => matches(t, filter))
```

so it can never disagree with `todos` or `filter`. Every mutation is immutable:

- add → `[...prev, { id: crypto.randomUUID(), text, done: false }]`
- toggle → `prev.map(t => t.id === id ? { ...t, done: !t.done } : t)`
- delete → `prev.filter(t => t.id !== id)`
- edit → `prev.map(t => t.id === editingId ? { ...t, text } : t)`

Items are keyed by `id`. The add and edit controls are real `<form>`s, so Enter submits
each without extra key handling.

## Key decisions & tradeoffs

- **Edit buffer as separate UI state.** `editingId`/`editingText` live outside the todo
  objects, so an in-progress, unsaved edit never touches the data. Saving is the single
  point that writes `text` back; an empty trimmed edit is a no-op that just closes edit
  mode. Storing the draft on the todo itself would blur "what is saved" with "what is
  being typed".
- **`id` keys, not index keys.** Index keys tie React's identity to *position*. Delete
  the middle item and every row below shifts index — React then reuses the wrong DOM
  node and any per-row local state (an open edit field, focus, an animation) jumps to the
  neighbor. `id` keys pin identity to the item. The test that deletes the middle todo and
  checks the survivors keep their own `done` state guards the data side of this; the
  reconciliation side is the deeper reason.
- **Derived `visible` over stored `visible`.** A third state array would need syncing on
  every add/toggle/delete/filter change — a reliable source of stale-list bugs. Filtering
  on render is O(n) and always correct.
- **Trim on add and on save, keep as typed while editing.** Trimming happens at the
  commit boundary, not on every keystroke, so the user can type spaces mid-word.
- **Two empty states.** "No todos yet" (nothing exists) vs. "No <filter> todos" (the
  filter hides everything) are genuinely different messages to the user; both come from
  one derived `emptyMessage`.

## Complexity

- Each mutation is O(n) over the list (one `map`/`filter`), and rendering filters once,
  O(n). Fine for interactive list sizes; a virtualized list is the answer past a few
  thousand rows, orthogonal to this logic.

## What interviewers probe next

- *"Why do index keys actually break things if you store `done` in the data?"* — With
  `done` in component state the *data* survives, but any DOM-local or component-local
  state (an uncontrolled input, focus, CSS transition, an open edit row) follows the key,
  not the item — so it lands on the wrong row after a reorder/delete. Keys are about
  identity for reconciliation, not just about the visible text.
- *"How would you lift this list to a store / server?"* — Replace the `useState` reducers
  with a reducer or a mutation to an API; the immutable-update shapes map directly to
  optimistic updates. The derived `visible` and edit-buffer UI state stay local.
- *"What about performance with many rows?"* — Memoize rows (`React.memo`) with stable
  `id` keys and stable callbacks, or virtualize. The immutable updates already give
  cheap referential checks per row.
- *"Escape to cancel an edit?"* — Add an `onKeyDown` on the edit field that clears
  `editingId` without writing back — the buffer being separate makes cancel trivial
  (drop the buffer, keep the data).
