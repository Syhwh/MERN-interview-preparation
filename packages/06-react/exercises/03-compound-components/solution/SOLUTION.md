# Solution notes — Accessible Tabs (Compound Components)

## Approach

One context object is the whole design. `Tabs` owns:

- **Selection**, resolved as `value ?? internalValue` — a controllable-state pattern
  with no `useEffect` mirroring props into state. `selectValue` sets internal state only
  in uncontrolled mode and always fires `onValueChange`.
- **Id generation** via `useId()`: `tabId(v)` and `panelId(v)` produce the
  `aria-controls`/`aria-labelledby` handshake from a per-instance base, so two `Tabs` on
  a page never collide.
- **A tab registry** (`useRef<Map>`) that `Tabs.Tab` populates through a callback ref.
  Keyboard navigation reads it and sorts by live DOM order with
  `compareDocumentPosition`, so wrapper `<div>`s and reordering can never desync the
  navigation from what's on screen.

Children are dumb and declarative. `Tabs.Tab` computes its own `aria-selected`,
`tabIndex` (roving: `0` when selected, `-1` otherwise), and click handling from context.
`Tabs.Panel` renders its `role="tabpanel"` wrapper always (keeping `aria-controls`
valid) but mounts its **children** only when active — lazy panels with correct ARIA.

`Tabs.List` handles the keyboard. On an arrow/Home/End key it builds the enabled-tab
list in DOM order, finds the current tab (via `document.activeElement`, falling back to
the selected value), computes the target with modular arithmetic for wraparound, then
`focus()`es it and selects it — **automatic activation**.

## Key decisions & tradeoffs

- **Automatic vs. manual activation.** This implementation activates on arrow (focus and
  selection move together), the WAI-ARIA default. It's the right call when panels are
  cheap and local: users see content as they arrow through. Manual activation (arrow
  moves focus, `Enter`/`Space` activates) is better when activating a tab is expensive —
  e.g. each panel triggers a fetch — so you don't fire N requests while someone scans
  the tabs. The switch is localized to the `onKeyDown` handler: drop the `selectValue`
  call from arrow keys and add it to `Enter`/`Space`.
- **Registry + `compareDocumentPosition` over a children-order array.** Registering
  refs and deriving order from the DOM is immune to intermediate wrappers and to
  reordering, and needs no coordination between `List` and `Tab`. A
  `Children.map`-based index would break the moment someone wraps a tab in a layout
  component — exactly the composition-agnostic requirement.
- **`value ?? internal`, never a sync effect.** Mirroring `value` into state with
  `useEffect` is the classic controlled-component bug (an extra render, and a window
  where the two disagree). Resolving on read keeps a single source of truth.
- **Panel wrapper always rendered, children conditional.** Keeping the `tabpanel`
  element mounted keeps each tab's `aria-controls` pointing at a real node, while
  `{isActive ? children : null}` unmounts heavy subtrees. `hidden` on inactive panels
  keeps them out of the accessibility tree (and out of `getByRole` by default).
- **`useId` for ids.** Hand-built id strings (`\`tab-${value}\``) collide across
  instances and break when values repeat. `useId` gives a stable, SSR-safe, unique base.
- **Callback ref with cleanup** to register/unregister. React 19 calls the returned
  cleanup on unmount and when the ref identity changes (e.g. `disabled` flips), so the
  registry always reflects the live disabled state.

## What interviewers probe next

- *"Why not `Children.map` to inject props into tabs?"* — It couples the parent to the
  child tree shape and breaks with wrappers. Context decouples them; that's the entire
  reason compound components use context rather than cloning children.
- *"How do you support vertical tabs?"* — Add an `orientation` to context;
  `ArrowUp`/`ArrowDown` replace `ArrowLeft`/`ArrowRight`, and set `aria-orientation` on
  the tablist. The index math is unchanged.
- *"What if a controlled `value` points at a non-existent tab?"* — No tab has
  `aria-selected="true"` and no panel shows; you might warn in dev. It's the consumer's
  contract to pass a valid value, same as a `<select>`.
- *"Roving tabindex vs. `aria-activedescendant`?"* — Roving moves real DOM focus (used
  here, simplest for a handful of tabs). `aria-activedescendant` keeps focus on the
  tablist and points at a virtual active child — better for very large or virtualized
  lists where moving focus is costly.
