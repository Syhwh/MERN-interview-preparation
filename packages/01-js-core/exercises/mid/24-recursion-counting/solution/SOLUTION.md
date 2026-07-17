# Solution notes — Recursion: Counting at Any Depth

## Approach

All three functions share one recursion shape: **a leaf is the base case, a container is
the recursive case that combines its children's answers.** The only thing that differs is
how the child answers are combined — a sum for the counters, a `1 + max` for depth.

- `isContainer` decides array-or-plain-object; `childrenOf` yields the values to recurse
  into (elements for arrays, `Object.values` for objects). Keeping these two helpers tiny
  means each public function reads as "base case, then combine over children".
- `countDeep` sums `predicate ? 1 : 0` over the tree. The predicate is applied **only at
  leaves**, so containers are counted only through the values they hold.
- `countOccurrences` doesn't re-walk the tree — it delegates to `countDeep` with a
  `sameValueZero` predicate. One traversal engine, two behaviours.
- `maxDepth` returns `1 + Math.max(0, ...childDepths)`. The `Math.max(0)` floor is doing
  quiet work: for an empty container the spread is empty, so it evaluates to `1 + 0 = 1`
  with no special-case branch.

## Key decisions & tradeoffs

- **What is a "container"?** Only arrays and plain objects (`Object.getPrototypeOf` is
  `Object.prototype` or `null`). This deliberately keeps `null`, `Date`, `Map`, and class
  instances on the leaf side. Using `typeof x === 'object'` alone would try to traverse
  `null` (crash) and treat every class instance as a bag of internal fields.
- **SameValueZero, not `===`.** `countOccurrences(x, NaN)` must count `NaN` leaves, and
  `===` says `NaN !== NaN`. The `a !== a && b !== b` trick detects the two NaNs; `===`
  already collapses `+0`/`-0`, which is the behaviour we want.
- **Reuse over duplication.** Routing `countOccurrences` through `countDeep` means the
  traversal logic (what counts as a container, how children are read) lives in exactly one
  place. If the container rules change, both functions stay correct.
- **`reduce` vs a manual accumulator.** `reduce(..., 0)` expresses "combine children into a
  running total" declaratively and handles the empty-children case for free.

## Complexity

- Every function visits each node once: **O(n)** time in the number of nodes, **O(d)** call
  stack for depth `d`. `countOccurrences` adds only an O(1) comparison per leaf.
- For pathologically deep inputs the recursion depth equals the nesting depth, which can
  overflow the call stack — see the follow-ups.

## What interviewers probe next

- *"Why not `typeof x === 'object'` to detect containers?"* — It's true for `null`, arrays,
  `Date`, and every class instance. You'd crash on `null` and wrongly descend into objects
  that aren't plain data. A prototype check draws the line at "plain data structure".
- *"What if the structure is 100k levels deep?"* — Recursion overflows the stack. Convert to
  an explicit stack/queue (push children as you pop) for an iterative DFS/BFS that trades
  call-stack depth for heap memory.
- *"Circular references?"* — This walk would recurse forever. Guard with a `WeakSet` of
  visited containers, skipping any already seen.
- *"How would `countOccurrences` handle a container as the target?"* — Currently it only
  matches leaves. You'd extend it to test the container node itself before descending, and
  decide whether structural or reference equality is intended (reference, most likely).
