# Solution notes — Controlled Forms

## Approach

The whole form hangs off two pieces of state: `values` (the three fields) and a
`touched` map (which fields the user has left). Everything else is **derived**:

```ts
const errors = validate(values)     // pure function, recomputed each render
const isValid = Object.keys(errors).length === 0
```

Because `errors` is computed from `values` on every render, the classic bug — a
mirrored `errors` state that lags a keystroke behind — cannot happen. There is no
`useEffect` in the component at all; validation is synchronous and pure.

Errors are shown per field only when that field is `touched` (blurred) — `showError`
returns the message or `undefined`. That keeps a freshly mounted form silent. On a
submit attempt while invalid, `handleSubmit` flips every field to touched so all
messages appear at once, then bails without calling `onSubmit`.

## Key decisions & tradeoffs

- **Derived errors over stored errors.** Validation is a pure `values -> errors`
  function. Storing errors in state would mean a second source of truth to keep in
  sync; deriving them removes the class of drift bugs entirely.
- **`touched` gating.** The alternative — showing errors immediately — nags the user on
  a form they have not filled in. Gating on blur (with submit forcing all-touched) is
  the common, humane behavior.
- **Guard in `handleSubmit` and disable the button.** The disabled button is the visible
  affordance, but a form still submits on Enter, so validity is re-checked in the
  handler. Two layers, each covering a different entry path.
- **`noValidate` on the form.** Without it the browser's native email/`required` popups
  fire first and fight the custom messages. Turning native validation off makes the
  component the single authority.
- **Accessibility wired in, not bolted on.** `role="alert"` announces new errors,
  `aria-invalid` marks the field, and `aria-describedby` links input to message so a
  screen reader reads them together. `aria-*` attributes are set to `undefined` (not
  `false`/empty) when clean, so they drop out of the DOM.
- **One change handler factory** (`handleChange(field)`) instead of three near-identical
  handlers keeps the field wiring uniform.

## Complexity

- O(1) work per keystroke (one `setState`, one `validate` pass over three fields). No
  effects, no timers, nothing to clean up.

## What interviewers probe next

- *"Why not validate on every change instead of on blur?"* — You can; the errors are
  derived either way. Gating on `touched` is purely a UX choice about *when* to reveal
  them. On-change validation for an already-touched field is a nice middle ground.
- *"How would you handle async validation (email already taken)?"* — That needs an
  effect or an event handler that calls the API, plus a pending/served state per field —
  a different shape from pure synchronous rules. Keep sync rules sync; add async
  separately so a slow network check never blocks local validation.
- *"How do you scale this to 20 fields?"* — Extract a `useForm`-style hook (values +
  touched + a schema), or reach for react-hook-form / a schema validator (zod). The
  derived-errors, touched-gating, guarded-submit shape stays the same.
- *"What about trimming before submit?"* — The contract here submits values as typed;
  trimming for `name` is only used for the *validity* check. If the backend wants
  trimmed values, trim in the `onSubmit` payload, not in the input (trimming mid-type
  fights the user).
