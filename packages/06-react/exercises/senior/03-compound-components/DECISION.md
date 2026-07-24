# Decision record — senior/03 Compound Components

## The choice
When keyboard focus moves between tabs (ArrowLeft/Right), does the newly focused tab
**activate** immediately, or only when the user confirms with Enter/Space?

- **Automatic activation** — moving focus selects the tab and reveals its panel in the
  same motion. One keypress, one result.
- **Manual activation** — arrows move focus only; the panel changes on Enter/Space.

Both are valid WAI-ARIA authoring patterns.

## What each optimizes for
**Automatic** optimizes for *speed and discoverability* — a sighted keyboard user sees each
panel as they arrow across, which is ideal when panels are cheap to render and there are
few of them.

**Manual** optimizes for *cost and screen-reader clarity* — if activating a tab triggers
expensive work (a data fetch, a heavy render) or there are many tabs, auto-activating every
one as focus passes is wasteful and noisy for assistive tech. Manual lets the user land
before committing.

## Your choice and why
<The decision, and the constraint that drove it. The suite accepts either — the
activation test branches on your `aria-selected` behavior — so state which you built.>

## What would change your mind
<How many tabs? How expensive is activating one (fetch? heavy subtree?)? Who are the
primary users (power users vs assistive-tech)?>

## What breaks first
<Under what conditions does your choice hurt — a fetch storm as the user arrows across
with automatic activation? a confused user who arrowed but forgot to press Enter with
manual?>
