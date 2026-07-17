import { useState } from 'react'
import type { ChangeEvent, FocusEvent, FormEvent, ReactElement } from 'react'

/** The payload handed to `onSubmit` when the form is valid. */
export interface SignupValues {
  name: string
  email: string
  password: string
}

export interface SignupFormProps {
  onSubmit: (values: SignupValues) => void
}

type Field = keyof SignupValues

// Pragmatic "looks like an email" check — not RFC 5322, deliberately. A single
// `@`, something before it, and a dotted host after it catches the mistakes a
// signup form cares about without rejecting valid addresses.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Validation is a pure function of the current values, so `errors` is derived on
 * every render rather than mirrored into state — the two can never drift.
 */
function validate(values: SignupValues): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {}
  if (values.name.trim() === '') errors.name = 'Name is required'
  if (!EMAIL_RE.test(values.email)) errors.email = 'Enter a valid email address'
  if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters'
  }
  return errors
}

export function SignupForm({ onSubmit }: SignupFormProps): ReactElement {
  const [values, setValues] = useState<SignupValues>({
    name: '',
    email: '',
    password: '',
  })
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({})

  const errors = validate(values)
  const isValid = Object.keys(errors).length === 0

  const handleChange =
    (field: Field) => (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target
      setValues((prev) => ({ ...prev, [field]: value }))
    }

  const handleBlur = (field: Field) => (_event: FocusEvent<HTMLInputElement>) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // Guard even though the button is disabled: a form can still be submitted by
    // pressing Enter, so validity is enforced here, not just in the UI.
    if (!isValid) {
      setTouched({ name: true, email: true, password: true })
      return
    }
    onSubmit(values)
  }

  const showError = (field: Field): string | undefined =>
    touched[field] ? errors[field] : undefined

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div>
        <label htmlFor="signup-name">Name</label>
        <input
          id="signup-name"
          name="name"
          type="text"
          value={values.name}
          onChange={handleChange('name')}
          onBlur={handleBlur('name')}
          aria-invalid={showError('name') ? true : undefined}
          aria-describedby={showError('name') ? 'signup-name-error' : undefined}
        />
        {showError('name') ? (
          <span id="signup-name-error" role="alert">
            {errors.name}
          </span>
        ) : null}
      </div>

      <div>
        <label htmlFor="signup-email">Email</label>
        <input
          id="signup-email"
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange('email')}
          onBlur={handleBlur('email')}
          aria-invalid={showError('email') ? true : undefined}
          aria-describedby={showError('email') ? 'signup-email-error' : undefined}
        />
        {showError('email') ? (
          <span id="signup-email-error" role="alert">
            {errors.email}
          </span>
        ) : null}
      </div>

      <div>
        <label htmlFor="signup-password">Password</label>
        <input
          id="signup-password"
          name="password"
          type="password"
          value={values.password}
          onChange={handleChange('password')}
          onBlur={handleBlur('password')}
          aria-invalid={showError('password') ? true : undefined}
          aria-describedby={
            showError('password') ? 'signup-password-error' : undefined
          }
        />
        {showError('password') ? (
          <span id="signup-password-error" role="alert">
            {errors.password}
          </span>
        ) : null}
      </div>

      <button type="submit" disabled={!isValid}>
        Sign up
      </button>
    </form>
  )
}
