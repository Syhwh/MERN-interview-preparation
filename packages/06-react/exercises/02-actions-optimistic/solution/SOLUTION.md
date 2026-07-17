# Solution notes — Form Actions with Optimistic UI

## Approach

Three pieces of React 19 state, each with one job:

1. **`useState<Todo[]>`** — the committed truth. Only mutated on a successful action.
2. **`useOptimistic(todos, reducer)`** — the *rendered* list. The reducer appends a
   `{ pending: true }` entry for the in-flight text. This is what the `<ul>` maps over.
3. **`useActionState`** — owns only the **error channel** (`string | null`). Its async
   reducer *is* the form's `action`.

The action does everything in one linear path: trim + validate → `addOptimisticTodo` →
`await addTodoAction` → on success `setTodos` + clear input + return `null`; on failure
return the error string. There is no `onSubmit`, no `isSubmitting`, no manual insert/remove
of rows.

**Rollback is free.** `useOptimistic`'s extra entry only lives for the duration of the
action's transition. When the action returns without `setTodos` having added the todo
(the failure path), the optimistic layer simply reverts to the base `todos` — the ghost
row vanishes with zero cleanup code. On success, `setTodos` adds the *real* server todo
(with its server id), so when the transition ends the optimistic entry is replaced by an
identical-looking permanent one.

`SubmitButton` is a **child** of the form and reads `useFormStatus().pending`. That's the
whole reason it exists as a separate component (see below).

## Key decisions & tradeoffs

- **`useFormStatus` must be in a descendant of the `<form>`.** It works like a context
  consumer that reads the nearest ancestor form's transition status. Called in the
  component that *renders* the form, it sees no form above it and returns
  `pending: false` forever. The fix is structural, not a hook-order trick — hence the
  `SubmitButton` child. This is the single most common gotcha with Actions.
- **Controlled input on purpose.** React 19 auto-resets *uncontrolled* fields after a
  form action runs — success or failure. That would wipe the user's text on a failed
  submit. Controlling `value`/`onChange` and clearing it *only* on the success path
  gives "keep text on error, clear on success" precisely.
- **Error state, not derived state.** Validation and server errors flow through the same
  `useActionState` return value into one `role="alert"`. A successful run returns `null`,
  which clears any prior error automatically — no separate "reset error" call.
- **`useOptimistic` over manual list surgery.** Inserting a temp row into `todos` and
  splicing it out on failure is the exact bug factory Actions replace: you have to track
  temp ids, handle out-of-order settles, and undo on error. `useOptimistic` ties the temp
  row's lifetime to the transition, so rollback can't be forgotten.
- **Serialized submissions.** React queues actions dispatched to the same form; each
  queued submit captures its own `FormData` at dispatch time. A rapid double-submit runs
  both actions in order, each appending exactly one todo — no dropped or duplicated rows.
  The test drives this by dispatching the second submit while the first is pending (the
  button is disabled, so it submits the form element directly, as pressing Enter would).

## What interviewers probe next

- *"Why is `useFormStatus` in a child and not `useActionState`'s `isPending`?"* —
  `useActionState` also returns a pending flag; either works for disabling the button.
  `useFormStatus` is the idiomatic answer when the submit control is a reusable component
  that shouldn't need the pending flag threaded through props. Knowing *both* exist and
  when each fits is the senior signal.
- *"What happens to the optimistic row if the component unmounts mid-action?"* — The
  transition is torn down with the tree; there is no committed state to leak. (The test
  settles in-flight actions before unmount precisely to keep React's async act cleanly
  flushed and warning-free — standard test hygiene.)
- *"How would you keep the input's text on success but move focus back to it?"* — Clearing
  is a `setState`; focus is a ref + a `flushSync` or an effect keyed on submit count.
  Actions don't manage focus, so that stays imperative.
- *"Optimistic id collisions?"* — The optimistic entry uses a synthetic key
  (`optimistic:<text>`) that never touches the committed list; the server id replaces it
  on reconcile. For duplicate pending texts you'd switch to a monotonic counter or
  `crypto.randomUUID()` for the temp key.
