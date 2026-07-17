import type { ReactElement } from 'react'

/** A single todo item. `id` is stable for the lifetime of the item. */
export interface Todo {
  id: string
  text: string
  done: boolean
}

export type Filter = 'all' | 'active' | 'completed'

export interface TodoListProps {
  /** Optional seed items; defaults to an empty list. */
  initialTodos?: Todo[]
}

/**
 * A self-contained todo list.
 *
 * Contract (see README.md):
 * - Add: a text field + "Add" button appends a trimmed, non-empty todo.
 * - Toggle: a checkbox flips `done`.
 * - Delete: a per-item button removes it.
 * - Edit: a per-item "Edit" button swaps the label for a text field; "Save"
 *   commits the trimmed text (an empty edit is ignored — the old text stays).
 * - Filter: "All" / "Active" / "Completed" tabs narrow the visible list.
 * - Items are keyed by `id` (never the array index).
 * - When the visible list is empty, an empty-state message is shown.
 */
export function TodoList(_props: TodoListProps): ReactElement {
  throw new Error('Not implemented')
}
