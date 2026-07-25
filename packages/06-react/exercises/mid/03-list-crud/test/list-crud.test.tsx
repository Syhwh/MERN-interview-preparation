import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { TodoList } from '../src/index.js'
import type { Todo } from '../src/index.js'

afterEach(cleanup)

const seed: Todo[] = [
  { id: 'a', text: 'Buy milk', done: false },
  { id: 'b', text: 'Walk dog', done: true },
]

const newTodoInput = () => screen.getByLabelText('New todo')
const addButton = () => screen.getByRole('button', { name: /add/i })
const tab = (name: RegExp) => screen.getByRole('button', { name })

describe('normal cases', () => {
  it('adds a trimmed todo and clears the input', async () => {
    const user = userEvent.setup()
    render(<TodoList />)

    await user.type(newTodoInput(), '  Write tests  ')
    await user.click(addButton())

    expect(screen.getByText('Write tests')).toBeInTheDocument()
    expect(newTodoInput()).toHaveValue('')
  })

  it('toggles a todo done via its checkbox', async () => {
    const user = userEvent.setup()
    render(<TodoList initialTodos={[{ id: 'a', text: 'Buy milk', done: false }]} />)

    const checkbox = screen.getByRole('checkbox', { name: /toggle buy milk/i })
    expect(checkbox).not.toBeChecked()

    await user.click(checkbox)
    expect(screen.getByRole('checkbox', { name: /toggle buy milk/i })).toBeChecked()
  })

  it('deletes a todo', async () => {
    const user = userEvent.setup()
    render(<TodoList initialTodos={seed} />)

    await user.click(screen.getByRole('button', { name: /delete buy milk/i }))

    expect(screen.queryByText('Buy milk')).not.toBeInTheDocument()
    expect(screen.getByText('Walk dog')).toBeInTheDocument()
  })

  it('edits a todo inline and saves the new text', async () => {
    const user = userEvent.setup()
    render(<TodoList initialTodos={[{ id: 'a', text: 'Buy milk', done: false }]} />)

    await user.click(screen.getByRole('button', { name: /edit buy milk/i }))

    const editField = screen.getByLabelText('Edit todo')
    await user.clear(editField)
    await user.type(editField, 'Buy oat milk')
    await user.click(screen.getByRole('button', { name: /save/i }))

    expect(screen.getByText('Buy oat milk')).toBeInTheDocument()
    expect(screen.queryByText('Buy milk')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Edit todo')).not.toBeInTheDocument()
  })

  it('filters to Active and Completed subsets', async () => {
    const user = userEvent.setup()
    render(<TodoList initialTodos={seed} />)

    await user.click(tab(/^completed$/i))
    expect(screen.getByText('Walk dog')).toBeInTheDocument()
    expect(screen.queryByText('Buy milk')).not.toBeInTheDocument()

    await user.click(tab(/^active$/i))
    expect(screen.getByText('Buy milk')).toBeInTheDocument()
    expect(screen.queryByText('Walk dog')).not.toBeInTheDocument()

    await user.click(tab(/^all$/i))
    expect(screen.getByText('Buy milk')).toBeInTheDocument()
    expect(screen.getByText('Walk dog')).toBeInTheDocument()
  })

  it('marks the active filter tab as pressed', async () => {
    const user = userEvent.setup()
    render(<TodoList initialTodos={seed} />)

    expect(tab(/^all$/i)).toHaveAttribute('aria-pressed', 'true')

    await user.click(tab(/^active$/i))
    expect(tab(/^active$/i)).toHaveAttribute('aria-pressed', 'true')
    expect(tab(/^all$/i)).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('edge cases', () => {
  it('ignores an attempt to add an empty / whitespace-only todo', async () => {
    const user = userEvent.setup()
    render(<TodoList />)

    await user.type(newTodoInput(), '    ')
    await user.click(addButton())

    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
    expect(screen.getByText(/no todos yet/i)).toBeInTheDocument()
  })

  it('shows an empty-state message when no todos exist', () => {
    render(<TodoList />)
    expect(screen.getByText(/no todos yet/i)).toBeInTheDocument()
  })

  it('shows a filter-specific empty message when the subset is empty', async () => {
    const user = userEvent.setup()
    render(<TodoList initialTodos={[{ id: 'a', text: 'Buy milk', done: false }]} />)

    await user.click(tab(/^completed$/i))
    expect(screen.getByText(/no completed todos/i)).toBeInTheDocument()
  })

  it('ignores an edit that leaves the text empty, keeping the original', async () => {
    const user = userEvent.setup()
    render(<TodoList initialTodos={[{ id: 'a', text: 'Buy milk', done: false }]} />)

    await user.click(screen.getByRole('button', { name: /edit buy milk/i }))
    const editField = screen.getByLabelText('Edit todo')
    await user.clear(editField)
    await user.click(screen.getByRole('button', { name: /save/i }))

    expect(screen.getByText('Buy milk')).toBeInTheDocument()
    expect(screen.queryByLabelText('Edit todo')).not.toBeInTheDocument()
  })

  it('deleting the head row does not remount the surviving rows (stable keys)', async () => {
    // Index-keyed lists survive the aria-label assertions elsewhere in this
    // file because every row's props get rewritten after a shift. What index
    // keys can NOT fake is DOM-node identity: deleting the head with
    // key={index} re-hosts "Third" in the node that used to render "Second"
    // and destroys the tail node. Stable ids keep each logical row on its
    // own DOM node (same probe lesson as 08-conditional-lists' onItemMount).
    const user = userEvent.setup()
    render(
      <TodoList
        initialTodos={[
          { id: 'a', text: 'First', done: false },
          { id: 'b', text: 'Second', done: false },
          { id: 'c', text: 'Third', done: false },
        ]}
      />,
    )

    const secondBefore = screen.getByRole('checkbox', { name: /toggle second/i })
    const thirdBefore = screen.getByRole('checkbox', { name: /toggle third/i })

    await user.click(screen.getByRole('button', { name: /delete first/i }))

    expect(screen.getByRole('checkbox', { name: /toggle second/i })).toBe(secondBefore)
    expect(screen.getByRole('checkbox', { name: /toggle third/i })).toBe(thirdBefore)
  })

  it('row-local DOM state stays with its logical row when the head is deleted', async () => {
    // `indeterminate` is DOM-only state React never writes — a stand-in for
    // any uncontrolled per-row state (focus, scroll, input drafts). It must
    // travel with the logical row, which only stable keys guarantee.
    const user = userEvent.setup()
    render(
      <TodoList
        initialTodos={[
          { id: 'a', text: 'First', done: false },
          { id: 'b', text: 'Second', done: false },
          { id: 'c', text: 'Third', done: false },
        ]}
      />,
    )

    const third = screen.getByRole('checkbox', {
      name: /toggle third/i,
    }) as HTMLInputElement
    third.indeterminate = true

    await user.click(screen.getByRole('button', { name: /delete first/i }))

    const survivors = {
      second: screen.getByRole('checkbox', { name: /toggle second/i }) as HTMLInputElement,
      third: screen.getByRole('checkbox', { name: /toggle third/i }) as HTMLInputElement,
    }
    expect(survivors.third.indeterminate).toBe(true)
    expect(survivors.second.indeterminate).toBe(false)
  })

  it('keeps each todo’s done state attached to the right item after a delete', async () => {
    const user = userEvent.setup()
    render(
      <TodoList
        initialTodos={[
          { id: 'a', text: 'First', done: false },
          { id: 'b', text: 'Second', done: true },
          { id: 'c', text: 'Third', done: false },
        ]}
      />,
    )

    // Delete the middle item; the remaining items keep their own done state
    // (a naive index-keyed list is where this kind of thing drifts).
    await user.click(screen.getByRole('button', { name: /delete second/i }))

    const list = screen.getByRole('list')
    expect(within(list).getByRole('checkbox', { name: /toggle first/i })).not.toBeChecked()
    expect(within(list).getByRole('checkbox', { name: /toggle third/i })).not.toBeChecked()
    expect(screen.queryByText('Second')).not.toBeInTheDocument()
  })
})
