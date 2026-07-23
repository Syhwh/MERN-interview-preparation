# 03 — Accessible Tabs (Compound Components)

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: compound components, React context, controlled/uncontrolled state, ARIA, roving tabindex, keyboard navigation

## Statement

Design-system work: build a `Tabs` component that other teams compose freely and that
passes an accessibility audit without a checklist scramble. The API is a **compound
component** — parent plus namespaced children sharing state through context — so
consumers write declarative markup and never wire `aria-*` attributes themselves.

Implement in `src/index.tsx`:

```tsx
<Tabs defaultValue="a" onValueChange={fn}>
  <Tabs.List>
    <Tabs.Tab value="a">First</Tabs.Tab>
    <Tabs.Tab value="b">Second</Tabs.Tab>
    <Tabs.Tab value="c" disabled>Third</Tabs.Tab>
  </Tabs.List>
  <Tabs.Panels>
    <Tabs.Panel value="a">Panel A</Tabs.Panel>
    <Tabs.Panel value="b">Panel B</Tabs.Panel>
    <Tabs.Panel value="c">Panel C</Tabs.Panel>
  </Tabs.Panels>
</Tabs>
```

```ts
interface TabsProps {
  value?: string          // controlled
  defaultValue?: string   // uncontrolled initial
  onValueChange?: (value: string) => void
  children: ReactNode
}
```

## Requirements

1. **Controlled and uncontrolled.** With `value`, the parent drives selection and the
   component never sets its own; `onValueChange` fires on every activation. With
   `defaultValue` (and no `value`), the component owns selection internally and still
   calls `onValueChange`.
2. **Context-based, composition-agnostic.** `Tabs.Tab` and `Tabs.Panel` read shared
   state from context, so they work wrapped in arbitrary intermediate elements
   (`<div>`, a custom layout component). Rendering a `Tabs.Tab` outside a `Tabs` throws
   a descriptive error.
3. **ARIA contract (tested exactly):**
   - `Tabs.List` → `role="tablist"`; each `Tabs.Tab` → `role="tab"`; each
     `Tabs.Panel` → `role="tabpanel"`.
   - The selected tab has `aria-selected="true"`, others `"false"`.
   - Each tab has `aria-controls` pointing at its panel's `id`, and each panel has
     `aria-labelledby` pointing back at its tab's `id`. Ids are generated and unique
     across multiple `Tabs` instances (use `useId`).
   - **Roving tabindex:** the selected tab has `tabIndex=0`; all others `tabIndex=-1`.
4. **Keyboard (automatic activation model):**
   - `ArrowRight`/`ArrowLeft` move focus **and** selection to the next/previous enabled
     tab, wrapping around the ends.
   - `Home`/`End` jump to the first/last enabled tab.
   - Disabled tabs are skipped by arrow/Home/End navigation and cannot be selected.
5. **Lazy panels.** Only the active panel's children are **mounted**. Switching tabs
   unmounts the previous panel's subtree and mounts the new one (verifiable by a probe
   that counts mounts).

## Edge cases you must handle

- `Tabs.Tab` / `Tabs.Panel` rendered outside a `Tabs` → descriptive thrown Error
- Controlled mode: internal clicks/keys call `onValueChange` but do **not** change the
  rendered selection unless the parent updates `value`
- Arrow navigation wraps (Right on the last tab → first; Left on the first → last)
- A `disabled` tab is skipped when navigating and ignored on click
- Intermediate wrapper elements between `Tabs.List` and `Tabs.Tab` don't break anything
- Two `Tabs` instances on the same page have non-colliding ids

## Constraints

- React 19, no external libraries (no Radix/Headless UI — you're building the thing
  those provide).
- Selection state uses a single source of truth resolved from
  `value ?? internalState` — no mirroring props into state, no `useEffect` to sync.
- Focus management uses refs on the tab elements; no `document.querySelector`.

## Example

```tsx
function Settings() {
  const [tab, setTab] = useState('profile')
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <Tabs.List>
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="billing">Billing</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panels>
        <Tabs.Panel value="profile"><ProfileForm /></Tabs.Panel>
        <Tabs.Panel value="billing"><BillingForm /></Tabs.Panel>
      </Tabs.Panels>
    </Tabs>
  )
}
```

## Design choice to document: automatic vs manual activation

This component uses **automatic activation**: moving with the arrow keys selects the
focused tab immediately (and thus swaps the panel). The alternative, **manual
activation**, moves focus with the arrows but only activates on `Enter`/`Space` — better
when activating a tab is expensive (a network fetch per panel). Automatic is the WAI-ARIA
default and the better fit for cheap, local panels; call out the tradeoff in an
interview. The `SOLUTION.md` explains why this implementation chose automatic.

## What a senior answer looks like

- One context object (`{ value, setValue, register/ids, orientation }`); children stay
  dumb and declarative
- Selection is `value ?? internal`; a tiny `useControllableState`-style helper, not a
  `useEffect` mirroring props into state
- `useId` per tab/panel pair for the `aria-controls`/`aria-labelledby` handshake — no
  hand-built id strings that collide across instances
- Roving tabindex + `ref.focus()` on arrow keys; the tab list computes the next
  **enabled** index (skipping disabled) with modular arithmetic for wraparound
- Lazy panels via conditional render of `children` (only the active panel returns its
  subtree) — inactive panels unmount, so heavy forms don't stay mounted
- Composition-agnostic: `Tabs.Tab` finds its state through context, so wrapper divs are
  irrelevant; the "outside a Tabs" error is a deliberate DX guardrail

## Run

- `pnpm vitest run packages/06-react/exercises/senior/03-compound-components` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/senior/03-compound-components` verifies the reference.
