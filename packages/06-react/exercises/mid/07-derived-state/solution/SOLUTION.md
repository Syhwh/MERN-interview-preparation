# Solution notes — Product List (derived state done right)

## Approach

Local state holds only the two *inputs*: `query` and `sort`. The rendered list is
a single derivation — `filter → sort` — computed inside one `useMemo` keyed on
`[products, query, sort]`. The component's output is a pure function of props and
that small state; nothing derived is ever mirrored into `useState`.

Filtering is a case-insensitive `includes` on the trimmed query (empty query =
everything). Sorting copies first (`[...filtered]`) because `Array.prototype.sort`
mutates in place, and the `products` prop belongs to the parent. `name` sorts with
`localeCompare`, `price` numerically.

`onRenderDerivation` is invoked at the top of the memo factory, so it fires
exactly when — and only when — the derivation recomputes. That's the observable
proof the memoization works.

## Key decisions & tradeoffs

- **`useMemo` over derived state + `useEffect`.** Storing the filtered array in
  its own state and resyncing with an effect is the canonical anti-pattern: it
  introduces a second source of truth that can drift, forces an extra render (state
  set in an effect), and is stale for one commit after props change. Deriving on
  render keeps a single source of truth and is correct on the very first render
  after any input changes.
- **Dependency array is exactly the inputs.** `[products, query, sort]` (plus the
  stable `onRenderDerivation`). No more (would over-invalidate), no fewer (would
  serve stale results — the classic exhaustive-deps bug).
- **Copy before sort.** Mutating the incoming array would corrupt the parent's
  data and can cause subtle bugs when the parent re-renders. `[...filtered].sort`
  is the cheap, correct move.
- **`useMemo` here is about correctness of the probe, not raw speed.** For a few
  hundred rows the filter/sort is cheap; memoization matters when the list is
  large or the derivation feeds a memoized child. The interview point is
  recognizing derived-vs-stored, not micro-optimizing.
- **Empty state as a branch.** Rendering `No products match.` instead of an empty
  `<ul>` is clearer for users and for assistive tech than an announced-but-empty
  list.

## Complexity

O(n) filter + O(n log n) sort per recompute, memoized so it only reruns on input
changes. Fine for realistic catalogs; virtualization/windowing is the next lever
if the list grows into the thousands.

## What interviewers probe next

- *"Why is storing the filtered list in state wrong?"* — Two sources of truth. The
  moment props change, stored state is stale until an effect catches up — an extra
  render and a stale frame. Derivation is correct by construction.
- *"When would `useMemo` here actually matter for performance?"* — When the
  derivation is expensive (large list, costly comparator) or when its result is
  passed to a `React.memo` child whose identity must stay stable across unrelated
  re-renders.
- *"How would you debounce the search?"* — Keep the input value in state
  (immediate), but debounce a separate `deferredQuery` (via `useDeferredValue` or a
  timer) and derive from that, so typing stays responsive while the list updates
  less often.
- *"What breaks if `onRenderDerivation` isn't stable?"* — It's in the dependency
  array, so an unstable reference would recompute every render. Production code
  omits it entirely; it exists only as a test probe and callers pass a stable fn.
