# 09 — Modal (portal + focus management)

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: createPortal, effects & cleanup, focus management, keyboard/click dismissal, dialog ARIA

## Statement

A modal has to escape its parent's DOM (so overflow/stacking contexts don't clip
it), trap the user's attention (focus moves in, Escape and backdrop dismiss), and
be polite on the way out (focus returns to whatever opened it). That's a portal
plus a couple of well-behaved effects.

Build a controlled `Modal`. The parent owns the `open` boolean and passes
`onClose`; the modal renders through a portal into `document.body`.

Implement in `src/index.tsx`:

```ts
export function Modal(props: {
  open: boolean
  onClose: () => void
  children: ReactNode
}): ReactNode
```

## Requirements

1. **Portal.** When `open`, render via `createPortal` into `document.body`: a
   backdrop element (tagged `data-testid="backdrop"`) wrapping a content box.
2. **Closed → null.** When `open` is false, render nothing (no backdrop, no
   children in the DOM).
3. **Dialog ARIA.** The content box has `role="dialog"` and
   `aria-modal="true"`.
4. **Escape closes.** While open, pressing `Escape` (anywhere) calls `onClose`.
   The listener must not be active while closed, and must be cleaned up.
5. **Backdrop vs content click.** A click on the backdrop itself calls `onClose`;
   a click that originates inside the content box does **not**.
6. **Focus in.** When the modal opens, move focus to the dialog content box (make
   it focusable with `tabIndex={-1}`).
7. **Focus restore.** When the modal closes, return focus to the element that was
   focused before it opened (typically the trigger).

## Edge cases you must handle

- `open={false}` renders `null` — nothing in `document.body`.
- Escape while closed does nothing (no stray listener).
- A click inside the content — including on the dialog box or a child button —
  does not close the modal.
- Closing after being open unmounts the portal content and restores focus.

## Constraints

- React 19 + `react-dom`'s `createPortal`. No focus-trap or modal libraries.
- No leaked `document` listeners after close/unmount.
- Do not distinguish backdrop from content clicks by relying on layout or
  coordinates.

## Example

```tsx
function Page() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <h2>Settings</h2>
        <button>Save</button>
      </Modal>
    </>
  )
}
// Open → focus lands in the dialog; Escape or backdrop click closes and
// returns focus to "Open".
```

## Run

- `pnpm vitest run packages/06-react/exercises/mid/09-portal-and-modal` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/09-portal-and-modal` verifies the reference.
