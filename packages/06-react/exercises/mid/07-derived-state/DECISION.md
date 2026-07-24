# Decision record — mid/07 Derived State

## The choice
The visible list is *derived* from source data plus a filter/sort. When you compute it,
do you wrap the derivation in `useMemo`, or compute it inline on every render?

- **Compute inline** — `const visible = items.filter(…).sort(…)` in the render body.
- **Memoize** — `const visible = useMemo(() => items.filter(…).sort(…), [items, …])`.

Note the non-choice: the derived value must NOT be mirrored into `useState` and synced
with an effect — that is the anti-pattern this exercise exists to kill, and it is wrong
regardless of the memo decision.

## What each optimizes for
**Inline** optimizes for *simplicity and correctness-by-construction* — there is no
dependency array to get wrong, no stale value, nothing to explain. For a list of tens or
low hundreds with cheap predicates, the recompute is invisible.

**Memoize** optimizes for *avoiding a measured cost* — a genuinely expensive derivation
(large N, heavy per-item work) or a stable reference needed by a downstream `React.memo`
child or effect dependency. Its cost: a dependency array you must keep honest, and memory
for the cached value; memoizing a cheap derivation is pure overhead and noise.

## Your choice and why
<The decision, and the constraint that drove it. "The list is small and the filter is a
substring match, so inline" is a complete senior answer — do not reach for useMemo without
a reason.>

## What would change your mind
<What N, what per-item cost, or what downstream referential-equality requirement would
justify memoizing?>

## What breaks first
<If you memoized: a wrong/missing dependency yields a stale list. If you inlined: at what N
or per-item cost does the recompute become visible on a keystroke?>
