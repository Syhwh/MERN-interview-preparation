import { useState } from 'react'
import type { ChangeEvent, FormEvent, ReactElement } from 'react'

export interface Todo {
  id: string
  text: string
  done: boolean
}

export type Filter = 'all' | 'active' | 'completed'

export interface TodoListProps {
  initialTodos?: Todo[]
}

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
]

function matches(todo: Todo, filter: Filter): boolean {
  if (filter === 'active') return !todo.done
  if (filter === 'completed') return todo.done
  return true
}

export function TodoList({ initialTodos = [] }: TodoListProps): ReactElement {
  const [todos, setTodos] = useState<Todo[]>(initialTodos)
  const [filter, setFilter] = useState<Filter>('all')
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')

  const visible = todos.filter((todo) => matches(todo, filter))

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = draft.trim()
    if (text === '') return // ignore empty / whitespace-only adds
    setTodos((prev) => [
      ...prev,
      { id: crypto.randomUUID(), text, done: false },
    ])
    setDraft('')
  }

  const toggle = (id: string) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, done: !todo.done } : todo,
      ),
    )
  }

  const remove = (id: string) => {
    setTodos((prev) => prev.filter((todo) => todo.id !== id))
  }

  const startEdit = (todo: Todo) => {
    setEditingId(todo.id)
    setEditingText(todo.text)
  }

  const saveEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = editingText.trim()
    // An empty edit is a no-op: keep the original text, just leave edit mode.
    if (text !== '') {
      setTodos((prev) =>
        prev.map((todo) =>
          todo.id === editingId ? { ...todo, text } : todo,
        ),
      )
    }
    setEditingId(null)
    setEditingText('')
  }

  const emptyMessage =
    todos.length === 0 ? 'No todos yet. Add one above.' : `No ${filter} todos.`

  return (
    <section>
      <form onSubmit={handleAdd}>
        <input
          aria-label="New todo"
          placeholder="What needs to be done?"
          value={draft}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setDraft(e.target.value)
          }
        />
        <button type="submit">Add</button>
      </form>

      <div role="tablist" aria-label="Filter todos">
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p>{emptyMessage}</p>
      ) : (
        <ul>
          {visible.map((todo) => (
            <li key={todo.id}>
              {editingId === todo.id ? (
                <form onSubmit={saveEdit}>
                  <input
                    aria-label="Edit todo"
                    value={editingText}
                    autoFocus
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setEditingText(e.target.value)
                    }
                  />
                  <button type="submit">Save</button>
                </form>
              ) : (
                <>
                  <input
                    type="checkbox"
                    checked={todo.done}
                    aria-label={`Toggle ${todo.text}`}
                    onChange={() => toggle(todo.id)}
                  />
                  <span onDoubleClick={() => startEdit(todo)}>{todo.text}</span>
                  <button
                    type="button"
                    aria-label={`Edit ${todo.text}`}
                    onClick={() => startEdit(todo)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${todo.text}`}
                    onClick={() => remove(todo.id)}
                  >
                    Delete
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
