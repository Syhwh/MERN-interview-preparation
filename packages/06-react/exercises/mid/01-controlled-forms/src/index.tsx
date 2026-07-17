import type { ReactElement } from 'react'

/** The payload handed to `onSubmit` when the form is valid. */
export interface SignupValues {
  name: string
  email: string
  password: string
}

export interface SignupFormProps {
  /** Called with the trimmed-nothing, as-typed values only when the form is valid. */
  onSubmit: (values: SignupValues) => void
}

/**
 * A controlled signup form.
 *
 * Contract (see README.md):
 * - `name`, `email`, `password` are controlled inputs.
 * - Validation: name non-empty, email looks like an email, password >= 8 chars.
 * - Each field shows an inline error (role="alert") once it has been interacted
 *   with or a submit was attempted; the error clears when the value becomes valid.
 * - The submit button is disabled until every field is valid.
 * - `onSubmit` is called exactly once, with the current values, only when valid —
 *   never when invalid.
 */
export function SignupForm(_props: SignupFormProps): ReactElement {
  throw new Error('Not implemented')
}
