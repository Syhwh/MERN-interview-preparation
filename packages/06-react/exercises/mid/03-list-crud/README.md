# 03 — List CRUD with Filters

**Difficulty**: Mid-Senior · **Time box**: 45 min · **Topics**: list state, controlled inputs, immutable updates, stable keys, filtering

## Statement

The humble todo list is the "can you hold a list in state correctly?" interview. Build
one that adds, toggles, deletes, edits inline, and filters — with immutable updates and
`id`-based keys, not the index-keyed version that quietly corrupts itself.

Implement, in `src/index.tsx`:

```tsx
interface Todo { id: string; text: string; done: boolean }
type Filter = 'all' | 'active' | 'completed'

function TodoList(props: { initialTodos?: Todo[] }): ReactElement
```

## Requirements

1. **Add** — a text field (accessible name `New todo`) and an `Add` button append a new
   todo. The text is trimmed; an empty or whitespace-only add is ignored. The input
   clears after a successful add.
2. **Toggle** — each item has a checkbox (accessible name `Toggle <text>`) that flips its
   `done` flag.
3. **Delete** — each item has a `Delete <text>` button that removes it.
4. **Edit inline** — an `Edit <text>` button swaps the item's label for a text field
   (accessible name `Edit todo`) and a `Save` button. Saving commits the trimmed text;
   an edit that leaves the text empty is ignored (the original text stays) and edit mode
   closes either way.
5. **Filter tabs** — `All` / `Active` / `Completed` buttons narrow the visible list.
   `Active` = not done, `Completed` = done. The current tab is marked
   `aria-pressed="true"`.
6. **Stable keys** — list items are keyed by `id`, never by array index.
7. **Empty state** — when the visible list is empty, show a message. Distinguish
   "nothing at all yet" from "nothing matches this filter".

## Edge cases you must handle

- Adding empty / whitespace-only text is a no-op.
- Saving an edit down to empty text keeps the original and exits edit mode.
- A filter that matches nothing shows a filter-specific empty message.
- Deleting one item leaves every other item's `done` state intact (the index-key trap).

## Constraints

- React 19 + TypeScript. No state libraries. All updates **immutable** (`map`/`filter`/
  spread — never mutate the array or an item in place).
- Ids are generated with `crypto.randomUUID()` (or any collision-free scheme), not the
  array index.
- Derive the visible list from `todos` + `filter` on render; do not keep a separate
  "visible" array in state.

## Example

```tsx
<TodoList initialTodos={[{ id: 'a', text: 'Buy milk', done: false }]} />
// type "Walk dog" → Add → two items
// check "Buy milk" → click Completed → only "Buy milk" shows
// Edit → change text → Save → label updates in place
```

## What a strong answer looks like

- **Immutable updates throughout** — `toggle`/`edit` use `map` returning new objects,
  `delete` uses `filter`. No `todos[i].done = ...`.
- **`id` keys, not index keys** — and the candidate can say *why*: index keys break
  reconciliation of any per-row local state (focus, edit buffers, animations) when the
  list reorders or an item is removed.
- **Visible list is derived**, not a third piece of state that can fall out of sync with
  `todos` and `filter`.
- **One edit buffer** (`editingId` + `editingText`), not a mutable field on the todo —
  the in-progress edit is UI state, kept out of the data until saved.
- Add and edit are real `<form>`s, so Enter submits — keyboard users are not stranded.
- Accessible handles on every control (`Toggle/Edit/Delete <text>`), so the list is
  operable and testable by role + name.

## Run

- `pnpm vitest run packages/06-react/exercises/mid/03-list-crud` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/03-list-crud` verifies the reference.
