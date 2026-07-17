import type { ReactNode } from 'react'

export interface Todo {
  id: string
  text: string
}

export type AddTodoResult =
  | { ok: true; todo: Todo }
  | { ok: false; error: string }

export interface TodoAppProps {
  /** Server action, injected via props for testability. */
  addTodoAction: (text: string) => Promise<AddTodoResult>
  initialTodos?: Todo[]
}

/**
 * Todo form built on React 19 Actions.
 *
 * Contract (see README.md for the full list):
 * - Submits through an Action (`useActionState`), never manual onSubmit.
 * - Pending todo appears immediately via `useOptimistic` with
 *   data-pending="true", aria-busy="true" and a "(saving…)" badge.
 * - Success reconciles the optimistic entry; failure removes it and shows the
 *   error in a role="alert" region.
 * - Submit button disabled while pending (`useFormStatus` in a child).
 * - Empty/whitespace input → validation error without calling the action.
 * - Input cleared on successful submit only.
 */
export function TodoApp(props: TodoAppProps): ReactNode {
  throw new Error('Not implemented')
}
