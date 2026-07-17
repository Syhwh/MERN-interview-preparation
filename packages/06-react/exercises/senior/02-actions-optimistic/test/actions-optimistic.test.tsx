import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TodoApp, type AddTodoResult } from '../src/index.js'

afterEach(cleanup)

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

let pending: Array<ReturnType<typeof deferred<AddTodoResult>>>
let addTodoAction: ReturnType<typeof vi.fn<(text: string) => Promise<AddTodoResult>>>

beforeEach(() => {
  pending = []
  addTodoAction = vi.fn((_text: string) => {
    const d = deferred<AddTodoResult>()
    pending.push(d)
    return d.promise
  })
})

async function settleAction(index: number, result: AddTodoResult) {
  await act(async () => {
    pending[index]!.resolve(result)
  })
}

/** The <li> that owns a todo's text (text and badge are separate spans). */
function itemOf(text: string): HTMLElement {
  const li = screen.getByText(text).closest('li')
  if (!li) throw new Error(`no list item for "${text}"`)
  return li
}

describe('normal cases', () => {
  it('renders the initial todos and an empty form', () => {
    render(
      <TodoApp
        addTodoAction={addTodoAction}
        initialTodos={[{ id: '1', text: 'Ship it' }]}
      />,
    )

    expect(screen.getByRole('form', { name: 'Add todo' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'New todo' })).toHaveValue('')
    expect(itemOf('Ship it')).not.toHaveAttribute('data-pending')
  })

  it('shows the optimistic todo immediately with a pending marker', async () => {
    const user = userEvent.setup()
    render(<TodoApp addTodoAction={addTodoAction} />)

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'Buy milk')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    const item = itemOf('Buy milk') // rendered before the action settles
    expect(item).toHaveAttribute('data-pending', 'true')
    expect(item).toHaveAttribute('aria-busy', 'true')
    expect(item).toHaveTextContent('(saving…)')
    expect(addTodoAction).toHaveBeenCalledExactlyOnceWith('Buy milk')

    // Settle so the action's transition completes before unmount.
    await settleAction(0, { ok: true, todo: { id: 's1', text: 'Buy milk' } })
  })

  it('disables the submit button while the action is pending', async () => {
    const user = userEvent.setup()
    render(<TodoApp addTodoAction={addTodoAction} />)

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'task')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled(),
    )
    await settleAction(0, { ok: true, todo: { id: 's1', text: 'task' } })
    expect(screen.getByRole('button', { name: 'Add' })).toBeEnabled()
  })

  it('reconciles the optimistic entry on success and clears the input', async () => {
    const user = userEvent.setup()
    render(<TodoApp addTodoAction={addTodoAction} />)
    const input = screen.getByRole('textbox', { name: 'New todo' })

    await user.type(input, 'Buy milk')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await settleAction(0, { ok: true, todo: { id: 'server-1', text: 'Buy milk' } })

    expect(screen.getAllByText('Buy milk')).toHaveLength(1)
    expect(itemOf('Buy milk')).not.toHaveAttribute('data-pending')
    expect(itemOf('Buy milk')).not.toHaveTextContent('(saving…)')
    expect(input).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('removes the optimistic entry on failure, shows the error, keeps the input text', async () => {
    const user = userEvent.setup()
    render(<TodoApp addTodoAction={addTodoAction} />)
    const input = screen.getByRole('textbox', { name: 'New todo' })

    await user.type(input, 'doomed')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(itemOf('doomed')).toHaveAttribute('data-pending', 'true')

    await settleAction(0, { ok: false, error: 'Server exploded' })

    expect(screen.queryByText('doomed')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Server exploded')
    expect(input).toHaveValue('doomed') // user can retry without retyping
  })

  it('rejects empty input client-side without calling the action', async () => {
    const user = userEvent.setup()
    render(<TodoApp addTodoAction={addTodoAction} />)

    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Todo text is required',
    )
    expect(addTodoAction).not.toHaveBeenCalled()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})

describe('edge cases', () => {
  it('treats whitespace-only input as empty — no action, no optimistic entry', async () => {
    const user = userEvent.setup()
    render(<TodoApp addTodoAction={addTodoAction} />)

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), '   ')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Todo text is required',
    )
    expect(addTodoAction).not.toHaveBeenCalled()
    expect(document.querySelector('[data-pending]')).toBeNull()
  })

  it('a successful submit clears a previous error', async () => {
    const user = userEvent.setup()
    render(<TodoApp addTodoAction={addTodoAction} />)
    const input = screen.getByRole('textbox', { name: 'New todo' })

    await user.click(screen.getByRole('button', { name: 'Add' })) // validation error
    expect(await screen.findByRole('alert')).toBeInTheDocument()

    await user.type(input, 'recovered')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await settleAction(0, { ok: true, todo: { id: 's1', text: 'recovered' } })

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(itemOf('recovered')).toBeInTheDocument()
  })

  it('queues a rapid double-submit — both todos appear exactly once', async () => {
    const user = userEvent.setup()
    render(<TodoApp addTodoAction={addTodoAction} />)
    const input = screen.getByRole('textbox', { name: 'New todo' })

    await user.type(input, 'one')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(addTodoAction).toHaveBeenCalledTimes(1)

    // The button is disabled while pending, so submit the form directly —
    // equivalent to pressing Enter in the input. React serializes actions on
    // the form; this dispatch queues behind the in-flight one, capturing its
    // own FormData now.
    await user.clear(input)
    await user.type(input, 'two')
    fireEvent.submit(screen.getByRole('form', { name: 'Add todo' }))
    expect(addTodoAction).toHaveBeenCalledTimes(1) // still queued

    await settleAction(0, { ok: true, todo: { id: 's1', text: 'one' } })
    await waitFor(() => expect(addTodoAction).toHaveBeenCalledTimes(2))
    expect(addTodoAction).toHaveBeenNthCalledWith(2, 'two')

    await settleAction(1, { ok: true, todo: { id: 's2', text: 'two' } })

    expect(screen.getAllByText('one')).toHaveLength(1)
    expect(screen.getAllByText('two')).toHaveLength(1)
    expect(document.querySelector('[data-pending]')).toBeNull()
  })

  it('renders an empty list when initialTodos is omitted', () => {
    render(<TodoApp addTodoAction={addTodoAction} />)
    expect(screen.getByRole('list')).toBeEmptyDOMElement()
  })
})
