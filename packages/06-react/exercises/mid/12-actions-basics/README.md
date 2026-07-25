# 12 — Form Actions Basics

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: React 19 Actions, useActionState, useOptimistic, useFormStatus, pending UI, form validation

**Feeds**: `senior/02-actions-optimistic` — senior adds optimistic rollback on error, nested `useFormStatus`, and concurrent submits.

## Statement

React 19 turns form submission into a first-class primitive called an **Action**. Instead
of an `onSubmit` handler that calls `preventDefault`, tracks an `isSubmitting` flag, and
serializes the fields by hand, you hand the `<form>` an `action` function and React does the
rest: it collects the fields into a `FormData`, runs your action, tracks pending state, and
resets the form. This exercise introduces the three hooks that make it work — one to own the
action and its result state, one to read pending status deep in the tree, and one to paint an
instant preview — on the happy path only.

Build `ContactForm` in `src/index.tsx`:

```tsx
interface ContactValues {
  name: string
  email: string
}

interface FieldErrors {
  name?: string // absent when valid
  email?: string
}

// The value the Action returns becomes the next render's state.
interface ContactFormState {
  ok: boolean
  errors?: FieldErrors
  values?: ContactValues
}

interface ContactFormProps {
  // Persists the contact and resolves the saved record. Injected for testability.
  onSubmit: (values: ContactValues) => Promise<ContactValues>
}

function ContactForm(props: ContactFormProps): ReactNode
```

The form has accessible name `"Contact form"`, a name input (accessible name `"Name"`, field
name `name`) and an email input (accessible name `"Email"`, field name `email`), and a submit
button.

## Requirements

1. **The form submits through an Action wired with `useActionState`** — no manual
   `onSubmit`/`preventDefault`. The action's signature is `(previousState, formData) =>
   nextState`: read the fields from `formData`, and **return** a `ContactFormState`. That
   return value *is* the state on the next render — this is the whole mental model of the
   hook. Seed it with `{ ok: false }`.
2. **Validation runs inside the action.** `name` is required (after `trim`); `email` must look
   like an address (`something@something`). On any error, return `{ ok: false, errors, values
   }` and render each message in a `role="alert"` element — **without calling** `onSubmit` and
   **without** an optimistic preview. Keep the typed text so the user can fix and retry.
3. **`useFormStatus` lives in a child `SubmitButton`.** It reports the pending state of the
   nearest ancestor `<form>`. While pending the button is **disabled** and reads `Saving…`;
   idle it reads `Send`. Because the hook reads an *ancestor* form, the button must be its own
   component rendered inside the form — a hook in the component that renders the form sees no
   form above it and reports `pending: false` forever.
4. **A `useOptimistic` preview shows the submission instantly.** On a valid submit, show the
   submitted value immediately — a `role="status"` region reading `Submitting <name>…` —
   **before** awaiting `onSubmit`, so it paints while the save is still in flight. When the
   save resolves, reconcile to `Saved <name>` and clear the inputs.
5. **Surface the owner's pending state too.** `useActionState` returns `isPending` alongside
   the state and action; set the form's `aria-busy` from it. (`isPending` is the *owner's*
   view of "in flight"; `useFormStatus` is the same fact read by a *descendant* — this
   exercise shows both.)

## Edge cases you must handle

- Empty submit → both `Name is required` and `Enter a valid email` render as alerts; `onSubmit`
  is never called; no `role="status"` preview appears.
- One valid, one invalid field → only the invalid field's error shows.
- Whitespace-only name (`"   "`) counts as missing.
- The optimistic `Submitting <name>…` is on screen *before* the save promise resolves; after it
  resolves the preview reconciles to `Saved <name>` and the inputs clear.

## Constraints

- React 19 only: `useActionState`, `useOptimistic` (from `react`), `useFormStatus` (from
  `react-dom`). No `useEffect` for any of this.
- Assume `onSubmit` succeeds — rollback on a failed save is `senior/02`'s job. Keep this to the
  happy path plus client-side validation.
- No external libraries.

## Example

```tsx
const onSubmit = async (values: ContactValues): Promise<ContactValues> => {
  const res = await fetch('/contact', { method: 'POST', body: JSON.stringify(values) })
  return res.json() // the saved record
}

<ContactForm onSubmit={onSubmit} />
// User types "Ada" / "ada@calc.org", hits Send → "Submitting Ada…" appears at once,
// button disabled and reading "Saving…"; on resolve it becomes "Saved Ada" and the
// inputs clear. Submitting empty → "Name is required" + "Enter a valid email", no save.
```

## What a senior answer looks like

- Reads the fields from `formData` (the Action's real input) rather than reaching for
  component state — the action signature is the point.
- Understands *why* `SubmitButton` is a separate component: `useFormStatus` reads the ancestor
  form via context, so it cannot sit in the renderer of that form.
- Calls the `useOptimistic` updater *before* the `await`, so the preview commits in the same
  pass — and knows the preview is reconciled from the base state, not manually torn down.
- Keeps validation inside the action and returns it as state, instead of a parallel
  `useState` error bag mutated by an effect.

## Run

- `pnpm vitest run packages/06-react/exercises/mid/12-actions-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/12-actions-basics` verifies the reference.
