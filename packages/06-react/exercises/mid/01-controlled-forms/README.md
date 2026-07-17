# 01 — Controlled Forms

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: controlled inputs, derived validation, accessibility, user-event

## Statement

Almost every app starts with a signup form, and almost every junior version of it
mirrors validation into state, forgets to disable submit, and pops errors on a
pristine field the moment it mounts. Build the version that a reviewer waves through.

Implement, in `src/index.tsx`, a controlled `SignupForm`:

```tsx
interface SignupValues {
  name: string
  email: string
  password: string
}

function SignupForm(props: { onSubmit: (values: SignupValues) => void }): ReactElement
```

`name`, `email`, and `password` are controlled inputs. Validation runs off the current
values, each field shows an inline, screen-reader-visible error once the user has
interacted with it, and `onSubmit` fires only when everything is valid.

## Requirements

1. All three inputs are **controlled** — their value comes from state and reflects
   exactly what the user typed.
2. Validation rules: `name` must be non-empty after trimming; `email` must look like an
   email (`something@host.tld`); `password` must be **at least 8 characters**.
3. Each field renders an inline error message with `role="alert"`, associated to its
   input via `aria-describedby`, and sets `aria-invalid` on the input. The error appears
   once the field has been **touched** (blurred) or a submit was attempted, and clears
   as soon as the value becomes valid.
4. The submit button is **disabled** while any field is invalid.
5. `onSubmit` is called **exactly once**, with the current `{ name, email, password }`,
   only on a valid submit. It is **never** called while the form is invalid.
6. Each field has an accessible label (`Name`, `Email`, `Password`) so it is reachable
   by `getByLabelText`.

## Edge cases you must handle

- A whitespace-only name counts as empty (invalid).
- A password of exactly 8 characters is valid (boundary).
- An invalid submit attempt marks all fields touched so every error surfaces at once.
- Fixing an invalid value clears its error without a full re-render dance.

## Constraints

- React 19 + TypeScript, no form libraries. No `useEffect` for validation — derive
  errors from values on render.
- Do not mirror `errors` into state; compute them. State holds only the values and which
  fields have been touched.
- Add `noValidate` to the form so your validation, not the browser's, is the authority.

## Example

```tsx
<SignupForm onSubmit={(values) => api.register(values)} />
// typing an invalid email then blurring → "Enter a valid email address" (role=alert)
// all three valid → button enabled → click → onSubmit({ name, email, password })
```

## What a strong answer looks like

- **Validation is a pure function of values**, called on render — `errors` and `values`
  can never drift, and there is no effect syncing them.
- State is minimal: `values` + a `touched` map. Errors and "is the form valid" are
  derived, not stored.
- Errors are gated on `touched`, so a freshly mounted form is quiet — no red text before
  the user has done anything.
- The submit handler still guards on validity (a form submits on Enter too), not just
  the disabled button — belt and suspenders.
- Accessible by construction: labels tie to inputs, `role="alert"` announces errors,
  `aria-invalid` / `aria-describedby` wire the input to its message.

## Run

- `pnpm vitest run packages/06-react/exercises/mid/01-controlled-forms` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/01-controlled-forms` verifies the reference.
