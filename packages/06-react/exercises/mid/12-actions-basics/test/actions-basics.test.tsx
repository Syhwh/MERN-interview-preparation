import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ContactForm, type ContactValues } from '../src/index.js'

afterEach(cleanup)

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

let pending: Array<ReturnType<typeof deferred<ContactValues>>>
let onSubmit: ReturnType<typeof vi.fn<(values: ContactValues) => Promise<ContactValues>>>

beforeEach(() => {
  pending = []
  onSubmit = vi.fn((_values: ContactValues) => {
    const d = deferred<ContactValues>()
    pending.push(d)
    return d.promise
  })
})

/** Resolve the Nth in-flight save inside act so React can commit the result. */
async function settleSave(index: number, saved: ContactValues) {
  await act(async () => {
    pending[index]!.resolve(saved)
  })
}

const nameInput = () => screen.getByRole('textbox', { name: 'Name' })
const emailInput = () => screen.getByRole('textbox', { name: 'Email' })

describe('normal cases', () => {
  it('renders an empty contact form', () => {
    render(<ContactForm onSubmit={onSubmit} />)

    expect(
      screen.getByRole('form', { name: 'Contact form' }),
    ).toBeInTheDocument()
    expect(nameInput()).toHaveValue('')
    expect(emailInput()).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows the submitted value optimistically BEFORE the save resolves, then reconciles', async () => {
    const user = userEvent.setup()
    render(<ContactForm onSubmit={onSubmit} />)

    await user.type(nameInput(), 'Ada')
    await user.type(emailInput(), 'ada@calc.org')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    // The save is still pending — the optimistic preview is already on screen.
    expect(screen.getByRole('status')).toHaveTextContent('Submitting Ada…')
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      name: 'Ada',
      email: 'ada@calc.org',
    })

    await settleSave(0, { name: 'Ada', email: 'ada@calc.org' })

    // Reconciled: the pending badge is gone, replaced by the saved confirmation.
    expect(screen.getByRole('status')).toHaveTextContent('Saved Ada')
    expect(screen.getByRole('status')).not.toHaveTextContent('Submitting')
  })

  it('disables the submit button and shows Saving… while the action is pending', async () => {
    const user = userEvent.setup()
    render(<ContactForm onSubmit={onSubmit} />)

    await user.type(nameInput(), 'Grace')
    await user.type(emailInput(), 'grace@navy.mil')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    const saving = await screen.findByRole('button', { name: 'Saving…' })
    expect(saving).toBeDisabled()
    await waitFor(() =>
      expect(screen.getByRole('form', { name: 'Contact form' })).toHaveAttribute(
        'aria-busy',
        'true',
      ),
    )

    await settleSave(0, { name: 'Grace', email: 'grace@navy.mil' })
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled()
  })

  it('clears the inputs and shows no error on a successful submit', async () => {
    const user = userEvent.setup()
    render(<ContactForm onSubmit={onSubmit} />)

    await user.type(nameInput(), 'Ada')
    await user.type(emailInput(), 'ada@calc.org')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await settleSave(0, { name: 'Ada', email: 'ada@calc.org' })

    expect(nameInput()).toHaveValue('')
    expect(emailInput()).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Saved Ada')
  })
})

describe('edge cases', () => {
  it('renders both field errors on an empty submit and never calls onSubmit', async () => {
    const user = userEvent.setup()
    render(<ContactForm onSubmit={onSubmit} />)

    await user.click(screen.getByRole('button', { name: 'Send' }))

    const alerts = await screen.findAllByRole('alert')
    const messages = alerts.map((a) => a.textContent)
    expect(messages).toContain('Name is required')
    expect(messages).toContain('Enter a valid email')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('flags only the invalid field when the other is valid', async () => {
    const user = userEvent.setup()
    render(<ContactForm onSubmit={onSubmit} />)

    await user.type(nameInput(), 'Ada')
    await user.type(emailInput(), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText('Enter a valid email')).toBeInTheDocument()
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('treats a whitespace-only name as missing', async () => {
    const user = userEvent.setup()
    render(<ContactForm onSubmit={onSubmit} />)

    await user.type(nameInput(), '   ')
    await user.type(emailInput(), 'ada@calc.org')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText('Name is required')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
