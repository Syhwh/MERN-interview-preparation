# 02 — Form Actions with Optimistic UI

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: React 19 Actions, useActionState, useOptimistic, useFormStatus, pending UI, error recovery

## Statement

Your team is migrating a todo product from hand-rolled `onSubmit` + `isSubmitting`
state to React 19 form Actions. The product bar is set by mobile users on bad
networks: when they hit *Add*, the todo must appear **instantly**, visibly marked as
saving, and then either settle into a real todo or roll back with a clear error —
never a frozen form, never a ghost item.

Implement `TodoApp` in `src/index.tsx`:

```tsx
interface Todo {
  id: string
  text: string
}

type AddTodoResult = { ok: true; todo: Todo } | { ok: false; error: string }

interface TodoAppProps {
  /** Server action, injected via props for testability. */
  addTodoAction: (text: string) => Promise<AddTodoResult>
  initialTodos?: Todo[]
}

function TodoApp(props: TodoAppProps): ReactNode
```

The component renders a form (accessible name `"Add todo"`) with a text input
(accessible name `"New todo"`, form field name `todo`), a submit button, and a list
of todos.

## Requirements

1. The form submits through a React 19 **Action** wired with `useActionState` — no
   manual `onSubmit`/`preventDefault`.
2. On submit, the pending todo appears in the list **immediately** via
   `useOptimistic`, marked as pending: `data-pending="true"`, `aria-busy="true"`, and
   a visible `(saving…)` badge on the list item.
3. When the action resolves `{ ok: true, todo }`, the optimistic entry is reconciled:
   the server todo (with its server-assigned `id`) replaces it and the pending marker
   disappears.
4. When the action resolves `{ ok: false, error }`, the optimistic entry is
   **removed** and `error` is shown in a `role="alert"` region.
5. The submit button is disabled while the action is pending, using `useFormStatus`.
6. Empty or whitespace-only input produces a client-side validation error in the
   `role="alert"` region **without calling** `addTodoAction` and without an
   optimistic entry.
7. The input is cleared on **successful** submit only — a failed submit keeps the
   user's text so they can retry.
8. Submitting again while a previous action is pending must queue correctly: React
   serializes actions on the same form, and both todos must each appear exactly once.

## Edge cases you must handle

- Rejection path: optimistic item removed, error visible, input text preserved
- Whitespace-only input (`"   "`) → validation error, action never called
- A successful submit clears any previous error from the alert region
- Rapid double-submit while pending → both actions run (serialized), each todo
  rendered exactly once, no duplicate or orphaned optimistic entries
- `initialTodos` omitted → renders an empty list

## Constraints

- React 19 only: `useActionState`, `useOptimistic`, `useFormStatus` (from
  `react-dom`). No `useEffect` for any of this — Actions make effects unnecessary here.
- The optimistic entry must come from `useOptimistic`, not from manually inserting
  and deleting rows in `todos` state.
- No external libraries.

## Example

```tsx
const addTodoAction = async (text: string): Promise<AddTodoResult> => {
  const res = await fetch('/api/todos', { method: 'POST', body: JSON.stringify({ text }) })
  if (!res.ok) return { ok: false, error: 'Could not save todo' }
  return { ok: true, todo: await res.json() }
}

<TodoApp addTodoAction={addTodoAction} initialTodos={[{ id: '1', text: 'Ship it' }]} />
// User types "Buy milk", hits Add → "Buy milk (saving…)" appears instantly,
// button disabled; on success the badge disappears and the input clears.
```

## Run

- `pnpm vitest run packages/06-react/exercises/senior/02-actions-optimistic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/senior/02-actions-optimistic` verifies the reference.
