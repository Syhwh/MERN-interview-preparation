import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SignupForm } from '../src/index.js'

afterEach(cleanup)

const nameInput = () => screen.getByLabelText('Name')
const emailInput = () => screen.getByLabelText('Email')
const passwordInput = () => screen.getByLabelText('Password')
const submitButton = () => screen.getByRole('button', { name: /sign up/i })

describe('normal cases', () => {
  it('renders controlled inputs that reflect what the user types', async () => {
    const user = userEvent.setup()
    render(<SignupForm onSubmit={vi.fn()} />)

    await user.type(nameInput(), 'Ada')
    await user.type(emailInput(), 'ada@example.com')
    await user.type(passwordInput(), 'password1')

    expect(nameInput()).toHaveValue('Ada')
    expect(emailInput()).toHaveValue('ada@example.com')
    expect(passwordInput()).toHaveValue('password1')
  })

  it('keeps submit disabled until every field is valid, then enables it', async () => {
    const user = userEvent.setup()
    render(<SignupForm onSubmit={vi.fn()} />)

    expect(submitButton()).toBeDisabled()

    await user.type(nameInput(), 'Ada')
    await user.type(emailInput(), 'ada@example.com')
    expect(submitButton()).toBeDisabled() // password still too short

    await user.type(passwordInput(), 'longenough')
    expect(submitButton()).toBeEnabled()
  })

  it('calls onSubmit exactly once with the entered values on a valid submit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<SignupForm onSubmit={onSubmit} />)

    await user.type(nameInput(), 'Grace')
    await user.type(emailInput(), 'grace@example.com')
    await user.type(passwordInput(), 'hopper42')
    await user.click(submitButton())

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Grace',
      email: 'grace@example.com',
      password: 'hopper42',
    })
  })

  it('shows a validation error after a field is touched, then clears it when fixed', async () => {
    const user = userEvent.setup()
    render(<SignupForm onSubmit={vi.fn()} />)

    await user.type(emailInput(), 'not-an-email')
    await user.tab() // blur the email field

    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i)
    expect(emailInput()).toHaveAttribute('aria-invalid', 'true')

    await user.clear(emailInput())
    await user.type(emailInput(), 'ada@example.com')

    expect(screen.queryByText(/valid email/i)).not.toBeInTheDocument()
    expect(emailInput()).not.toHaveAttribute('aria-invalid')
  })
})

describe('edge cases', () => {
  it('does not call onSubmit when the form is invalid', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<SignupForm onSubmit={onSubmit} />)

    await user.type(nameInput(), 'Ada')
    await user.type(emailInput(), 'bad-email')
    await user.type(passwordInput(), 'short') // < 8 chars

    // The submit button is disabled, so a click is a no-op.
    await user.click(submitButton())
    expect(onSubmit).not.toHaveBeenCalled()
    expect(submitButton()).toBeDisabled()
  })

  it('treats a whitespace-only name as empty', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<SignupForm onSubmit={onSubmit} />)

    await user.type(nameInput(), '   ')
    await user.type(emailInput(), 'ada@example.com')
    await user.type(passwordInput(), 'password1')

    expect(submitButton()).toBeDisabled()
    await user.click(submitButton())
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('surfaces a per-field error for each field the user touches while empty', async () => {
    const user = userEvent.setup()
    render(<SignupForm onSubmit={vi.fn()} />)

    // Tab through every field without entering anything, blurring each in turn.
    await user.click(nameInput())
    await user.tab() // blur name -> focus email
    await user.tab() // blur email -> focus password
    await user.tab() // blur password -> focus leaves (submit is disabled)

    const alerts = screen.getAllByRole('alert')
    expect(alerts.map((a) => a.textContent)).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/name is required/i),
        expect.stringMatching(/valid email/i),
        expect.stringMatching(/at least 8/i),
      ]),
    )
  })

  it('accepts an exactly-8-character password as valid', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<SignupForm onSubmit={onSubmit} />)

    await user.type(nameInput(), 'Ada')
    await user.type(emailInput(), 'ada@example.com')
    await user.type(passwordInput(), '12345678') // exactly 8

    expect(submitButton()).toBeEnabled()
    await user.click(submitButton())
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ password: '12345678' }),
    )
  })
})
