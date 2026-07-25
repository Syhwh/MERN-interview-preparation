# Decision record — senior/04 Render Performance

## The choice
This exercise fixes a re-render storm, and the render-budget tests grade the *outcome*.
The judgment to record is **what you memoized and, just as importantly, what you did not** —
because "memoize everything" is itself a wrong answer.

- **Targeted** — memoize only the components/values/callbacks the budget tests prove are
  re-rendering needlessly (the hot list rows, the stable callbacks their identity depends
  on), and leave the rest plain.
- **Blanket** — wrap every component in `React.memo` and every value/callback in
  `useMemo`/`useCallback`.

## What each optimizes for
**Targeted** optimizes for *the actual problem*: it cuts the wasted renders the tests
measure while keeping the code readable and the memo dependencies few enough to keep
correct.

**Blanket** *feels* safe but optimizes for nothing real: `React.memo` adds a props
comparison on every render, `useCallback`/`useMemo` add allocation and dependency arrays,
and a memo whose props change every render (because an upstream value wasn't stabilized)
pays the comparison cost for zero benefit. It also hides which stabilizations are
load-bearing, so the next editor breaks one without noticing.

## Your choice and why
<List what you memoized and the render-count evidence that justified each. For anything you
deliberately left un-memoized, say why it didn't need it.>

## What would change your mind
<What render-count measurement (per keystroke, per selection, per reorder) would make you
add — or remove — a specific memoization?>

## What breaks first
<Which single stabilization, if removed, brings the storm back? If you went blanket: what
does the next editor break by changing a prop's shape, and how would they notice?>
