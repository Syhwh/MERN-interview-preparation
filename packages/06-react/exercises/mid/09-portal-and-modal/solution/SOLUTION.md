# Solution notes — Modal (portal + focus management)

## Approach

When `open` is false the component returns `null` — no DOM, no listeners. When
open, it renders through `createPortal(..., document.body)`: a backdrop wrapping a
`role="dialog"` / `aria-modal="true"` box made focusable with `tabIndex={-1}`.

Two effects, each guarded on `open` and each cleaning up after itself:

1. **Focus.** On open, capture `document.activeElement` (the trigger) in a
   closure and `focus()` the dialog box. The effect's cleanup — which runs when
   `open` flips to false or the component unmounts — refocuses the captured
   element. Capturing in the closure (not a ref read at cleanup time) guarantees
   we restore to whatever was focused *at open time*.
2. **Escape.** On open, add a `keydown` listener on `document` that calls
   `onClose` for `Escape`, removed in cleanup. Because it's only attached while
   open, a closed modal has no global listener.

Backdrop dismissal uses `event.target === event.currentTarget`: the handler lives
on the backdrop, so it fires for every click that bubbles up, but only closes when
the click *originated on the backdrop itself*. A click inside the content has a
different `target`, so it's ignored — no `stopPropagation` needed.

## Key decisions & tradeoffs

- **Portal into `document.body`.** Rendering in place would let an ancestor's
  `overflow: hidden`, `transform`, or `z-index` stacking context clip or mis-layer
  the modal. A portal detaches it from that subtree while keeping it in the React
  tree (so context and events still flow).
- **Focus restore via effect cleanup + closure capture.** The cleanup naturally
  pairs "focus in on open" with "focus out on close". Capturing the trigger in the
  closure avoids a `useRef` dance and is correct even if focus moves around while
  the modal is open.
- **`target === currentTarget` over `stopPropagation`.** Both work, but the target
  check keeps the decision in one place (the backdrop) and doesn't swallow events
  the content might legitimately want to bubble. It's also immune to jsdom's lack
  of layout — no coordinate math.
- **Listener only while open.** Guarding the effect on `open` (early `return`)
  means no `keydown` listener exists on a closed modal, so background keystrokes
  aren't intercepted and there's nothing to leak.
- **Controlled `open`.** The parent owns visibility, matching how modals compose
  with routing/state; the component stays a pure function of its props.

## What this intentionally leaves out

A production dialog would also **trap** focus (Tab/Shift+Tab cycling within the
dialog), mark the background `inert` or `aria-hidden`, and wire
`aria-labelledby`/`aria-describedby`. Those are called out as follow-ups rather
than implemented, to keep the exercise focused on portal + effect discipline.

## What interviewers probe next

- *"Why a portal instead of rendering inline?"* — To escape ancestor clipping and
  stacking contexts. The modal stays in the React tree (events/context bubble
  normally) but lives at the top of the DOM for layering.
- *"How would you trap focus?"* — Query the focusable elements in the dialog and,
  on Tab from the last (or Shift+Tab from the first), wrap to the other end;
  optionally `inert` the rest of the page so the tab order can't escape.
- *"Where can focus restoration go wrong?"* — If the trigger unmounts while the
  modal is open, restoring focus to a detached node silently no-ops; you'd fall
  back to a sensible container. Also, reading `activeElement` at cleanup rather
  than capturing at open can restore to the wrong element.
- *"SSR concerns with `createPortal`?"* — `document` doesn't exist on the server;
  gate the portal on mount (an `isClient` flag or `useEffect`) so it only renders
  client-side.
