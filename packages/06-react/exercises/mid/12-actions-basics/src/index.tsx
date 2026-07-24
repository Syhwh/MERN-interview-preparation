import type { ReactNode } from 'react'

export interface ContactValues {
  name: string
  email: string
}

/** Per-field validation messages. A field is absent when it is valid. */
export interface FieldErrors {
  name?: string
  email?: string
}

/**
 * The value a React 19 form Action returns becomes the NEXT state — this is
 * that state. `ok` flips true once a submit succeeds; `errors` carries the
 * validation messages to render; `values` echoes what the user typed.
 */
export interface ContactFormState {
  ok: boolean
  errors?: FieldErrors
  values?: ContactValues
}

export interface ContactFormProps {
  /**
   * Persists the contact (e.g. POST /contact) and resolves the saved record.
   * Injected via props for testability. Assume it succeeds — error recovery is
   * senior/02's job.
   */
  onSubmit: (values: ContactValues) => Promise<ContactValues>
}

/**
 * Contact form built on the React 19 Actions triad. See README.md for the full
 * contract; the shape you must build:
 *
 * - Wire the <form>'s `action` with `useActionState(action, { ok: false })`.
 *   The action's signature is `(previousState, formData) => nextState`: read
 *   the fields from `formData`, validate, and RETURN a `ContactFormState` — the
 *   return value becomes `state` on the next render. `useActionState` also hands
 *   back `isPending` (the owner's view of "in flight") — surface it as the
 *   form's `aria-busy`.
 * - On a validation error, return `{ ok: false, errors, values }` WITHOUT
 *   calling `onSubmit`. Render each message in a `role="alert"` element. Fields:
 *   `name` (accessible name "Name", form field name `name`) required after
 *   trim; `email` (accessible name "Email", field name `email`) must look like
 *   an address. Keep the typed text so the user can fix and retry.
 * - On a valid submit, show the submission immediately via `useOptimistic`
 *   (a `role="status"` region reading "Submitting <name>…") BEFORE awaiting
 *   `onSubmit`, then reconcile to "Saved <name>" once it resolves. Clear the
 *   inputs on success only.
 * - Put the submit button in its OWN child component that calls `useFormStatus`
 *   — disabled while pending, labelled "Saving…" (idle: "Send"). `useFormStatus`
 *   reads the nearest ancestor <form>, so it must live inside the form, not in
 *   the component that renders it.
 */
export function ContactForm(_props: ContactFormProps): ReactNode {
  throw new Error('Not implemented')
}
