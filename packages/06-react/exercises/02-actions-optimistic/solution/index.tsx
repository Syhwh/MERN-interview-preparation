import { useActionState, useOptimistic, useState } from 'react'
import { useFormStatus } from 'react-dom'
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

type OptimisticTodo = Todo & { pending?: boolean }

/**
 * useFormStatus reads the status of the nearest ANCESTOR <form>, like a
 * context consumer. Called from the component that *renders* the form it
 * would report `pending: false` forever — hence this child component.
 */
function SubmitButton(): ReactNode {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending}>
      Add
    </button>
  )
}

export function TodoApp({
  addTodoAction,
  initialTodos = [],
}: TodoAppProps): ReactNode {
  const [todos, setTodos] = useState<Todo[]>(initialTodos)
  // Controlled on purpose: React 19 auto-resets UNCONTROLLED fields when a
  // form action runs, success or not. Controlling the input is what makes
  // "clear on success only" possible.
  const [text, setText] = useState('')

  const [optimisticTodos, addOptimisticTodo] = useOptimistic<
    OptimisticTodo[],
    string
  >(todos, (current, pendingText) => [
    ...current,
    { id: `optimistic:${pendingText}`, text: pendingText, pending: true },
  ])

  // useActionState holds only the error channel. Rollback on failure is
  // automatic: when the action's transition ends without setTodos having
  // added the todo, the optimistic state reverts to the base state.
  const [error, submitAction] = useActionState(
    async (
      _previous: string | null,
      formData: FormData,
    ): Promise<string | null> => {
      const value = String(formData.get('todo') ?? '').trim()
      if (value === '') return 'Todo text is required'

      addOptimisticTodo(value)
      const result = await addTodoAction(value)
      if (!result.ok) return result.error

      setTodos((current) => [...current, result.todo])
      setText('')
      return null
    },
    null,
  )

  return (
    <section>
      <form aria-label="Add todo" action={submitAction}>
        <input
          name="todo"
          aria-label="New todo"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <SubmitButton />
      </form>
      {error !== null && <p role="alert">{error}</p>}
      <ul>
        {optimisticTodos.map((todo) => (
          <li
            key={todo.id}
            data-pending={todo.pending ? 'true' : undefined}
            aria-busy={todo.pending ? true : undefined}
          >
            <span>{todo.text}</span>
            {todo.pending ? <span> (saving…)</span> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
