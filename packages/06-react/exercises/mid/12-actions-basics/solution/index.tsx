import { useActionState, useOptimistic, useState } from 'react'
import { useFormStatus } from 'react-dom'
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
 * validation messages to render; `values` echoes what the user typed so the
 * fields can be re-populated after a failed attempt.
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

/** The optimistic preview: the in-flight submission, or the last saved one. */
interface Preview {
  contact: ContactValues
  pending: boolean
}

/**
 * `useFormStatus` reads the status of the nearest ANCESTOR <form>, the way a
 * context consumer reads a provider. It only works from a component rendered
 * *inside* the form — a hook called by the component that renders the form
 * would report `pending: false` forever, because there is no form above it yet.
 * That is the entire reason the submit button is its own child component.
 */
function SubmitButton(): ReactNode {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending}>
      {pending ? 'Saving…' : 'Send'}
    </button>
  )
}

export function ContactForm({ onSubmit }: ContactFormProps): ReactNode {
  // Controlled inputs so we can clear them on success and leave them untouched
  // on a validation error (the user keeps their text to fix and retry).
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  // The reconciled base of the optimistic preview: whatever last saved.
  const [saved, setSaved] = useState<ContactValues | null>(null)
  const [preview, showPreview] = useOptimistic<Preview | null, ContactValues>(
    saved ? { contact: saved, pending: false } : null,
    (_current, submitted) => ({ contact: submitted, pending: true }),
  )

  // The Action: (previousState, formData) => nextState. React calls it when the
  // form is submitted, passing a FormData snapshot of the fields. Whatever it
  // returns becomes `state` on the next render. `isPending` is true for the
  // whole async lifetime of the Action — the owner's view of "in flight".
  const [state, formAction, isPending] = useActionState<
    ContactFormState,
    FormData
  >(
    async (_previous, formData) => {
      const values: ContactValues = {
        name: String(formData.get('name') ?? '').trim(),
        email: String(formData.get('email') ?? '').trim(),
      }

      const errors: FieldErrors = {}
      if (values.name === '') errors.name = 'Name is required'
      if (!/^[^@\s]+@[^@\s]+$/.test(values.email)) {
        errors.email = 'Enter a valid email'
      }
      if (errors.name !== undefined || errors.email !== undefined) {
        // Return early — do NOT call onSubmit and do NOT show an optimistic
        // preview. The returned state re-renders the form with the errors.
        return { ok: false, errors, values }
      }

      // Valid: show the submission immediately, then await the save. The
      // optimistic preview paints in this same commit, BEFORE onSubmit settles.
      showPreview(values)
      const record = await onSubmit(values)

      // Reconcile: promote the saved record to the base state. The preview now
      // reads from `saved` again — pending:false — so the badge clears.
      setSaved(record)
      setName('')
      setEmail('')
      return { ok: true, values: record }
    },
    { ok: false },
  )

  return (
    <section>
      <form aria-label="Contact form" action={formAction} aria-busy={isPending}>
        <label>
          Name
          <input
            name="name"
            aria-label="Name"
            aria-invalid={state.errors?.name !== undefined}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        {state.errors?.name !== undefined && (
          <p role="alert">{state.errors.name}</p>
        )}

        <label>
          Email
          <input
            name="email"
            aria-label="Email"
            aria-invalid={state.errors?.email !== undefined}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        {state.errors?.email !== undefined && (
          <p role="alert">{state.errors.email}</p>
        )}

        <SubmitButton />
      </form>

      {preview !== null && (
        <p role="status">
          {preview.pending
            ? `Submitting ${preview.contact.name}…`
            : `Saved ${preview.contact.name}`}
        </p>
      )}
    </section>
  )
}
