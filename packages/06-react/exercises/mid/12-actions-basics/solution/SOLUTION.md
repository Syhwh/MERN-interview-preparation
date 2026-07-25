# Solution — Form actions basics

## Approach

Three React 19 form primitives, each doing one job:

- **`useActionState(action, initial)`** owns the form. The `action` is
  `(previousState, formData) => nextState`; React runs it on submit, hands it a
  `FormData` snapshot, and whatever it returns becomes `state` on the next render.
  Validation returns `{ ok: false, errors, values }` early (no save); success awaits
  `onSubmit`, promotes the saved record, clears the inputs, and returns `{ ok: true }`.
  The hook's third tuple element, `isPending`, is the owner's "in flight" flag for the
  whole async lifetime of the action.
- **`useFormStatus()`** in a `SubmitButton` child reads the nearest ancestor `<form>`'s
  status — like a context consumer reads a provider. It must live *inside* the form, so
  the button is its own component; a `useFormStatus` call in the component that *renders*
  the form would report `pending: false` forever.
- **`useOptimistic(base, reducer)`** shows the submitted contact immediately with a
  `pending: true` badge, then reconciles to the saved record (`pending: false`) once
  `onSubmit` resolves — the optimistic preview paints in the same commit as the submit,
  before the network settles.

## Key decisions & tradeoffs

- **Controlled inputs** so a validation error leaves the user's text in place to fix,
  while success clears them. An uncontrolled form would need a `ref`/`key` reset dance.
- **Early return on validation** keeps `onSubmit` and the optimistic preview off the
  invalid path — no wasted request, no preview that has to be un-shown.
- **`onSubmit` injected via props** makes the form testable with a deferred promise and
  keeps the transport out of the component.
- **Happy-path optimism only**: the preview assumes success. Rolling it back when
  `onSubmit` *rejects* is deliberately left to `senior/02-actions-optimistic` — doing it
  here would pull in the error-boundary/rollback machinery that exercise is about.

## Complexity

Rendering is O(fields); no memoization is needed at this size. The optimistic state adds
one extra render per submit (the preview commit, then the reconcile).

## What interviewers probe next

- **"Why is `SubmitButton` a separate component?"** `useFormStatus` reads the *ancestor*
  form; called from the form's own renderer it sees no form above it and never reports
  pending. This is the single most common Actions-API mistake.
- **"What happens if `onSubmit` rejects?"** Here nothing catches it — the optimistic
  preview would be left showing a save that failed. Naming that gap (and that
  `useOptimistic` auto-reverts to base state when the action throws) is the bridge to
  senior/02.
- **"Why `useActionState` over a manual `useState` + `onSubmit` handler?"** The action
  model gives you pending state, sequential submissions, and progressive-enhancement
  (the form works before hydration) for free — state you'd otherwise wire by hand.
