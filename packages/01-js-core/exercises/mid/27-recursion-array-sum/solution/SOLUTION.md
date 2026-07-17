# Solution notes — Recursion: Array Sum, From Naive to Stack-Safe

## Approach

Four shapes of the same "add up the numbers" problem, each chosen to surface a distinct
recursion lesson:

1. **`sum` — linear, non-tail recursion.** `head + sum(rest)`. The addition happens
   *after* the recursive call returns, so each frame stays on the stack waiting. Depth
   equals `arr.length`.
2. **`sumTail` — tail recursion.** A running `acc` is threaded down; the recursive call
   is the final expression, with nothing left to compute on the way back up. This is the
   canonical accumulator pattern.
3. **`sumDeep` — tree recursion.** Iterate the array; recurse into each element that is
   itself an array, add each number leaf. Two base-ish guards: `Array.isArray(item)`
   (branch) and `typeof item === 'number' && !Number.isNaN(item)` (accumulate). Everything
   else — strings, booleans, `null`, `undefined`, objects, `NaN` — is silently skipped.
4. **`sumSafe` — trampoline.** The recursion is reified as **thunks**: `step(i, acc)`
   returns `() => step(i + 1, acc + arr[i])` instead of calling it. A tiny driver loop
   bounces thunks until one returns a plain number. Only one frame is ever live, so the
   stack never grows.

## Key decisions & tradeoffs

- **`sum` vs `sumTail` — why keep both?** They teach the difference between a frame that
  must survive until its child returns (non-tail) and one that need not (tail). The
  interview gotcha: *tail shape does not buy you stack safety in JavaScript.* The ES2015
  spec includes proper tail calls, but V8 (and thus Node/Chrome) never shipped them, so
  `sumTail` overflows at the same order of magnitude as `sum`. That's the whole
  motivation for `sumSafe`.
- **Why naive recursion overflows.** The engine's call stack is bounded (~10⁴–10⁵ frames
  in V8, depending on frame size). At 200 000 elements, `sum`/`sumTail` request 200 000
  nested frames and hit `RangeError: Maximum call stack size exceeded` long before
  finishing. `sum`'s `[head, ...rest]` also copies the tail on every call — O(n²) work —
  but the stack ceiling is the fatal wall.
- **Trampoline vs chunked recursion for `sumSafe`.** Both are valid.
  - *Trampoline* (used here): recursion expressed as thunks, driven by a loop that
    bounces them. Constant stack depth, purely recursive in spirit. The driver `while`
    isn't "a loop over the array" — it's the bounce mechanism; the walk is still driven
    by the recursive `step`.
  - *Chunked recursion*: `sumSafe(arr, i, acc)` sums a bounded slice with a small inner
    loop, then recurses once per chunk, giving depth `length / chunkSize`. Simpler but
    reintroduces a (bounded) loop.
- **`sumDeep` skips `NaN`.** `typeof NaN === 'number'`, so without the `Number.isNaN`
  guard a single stray `NaN` would turn the entire result into `NaN`. Skipping it is the
  robust, testable choice (and matches sibling exercise 10's `deepSum`).

## Complexity

- `sum`, `sumTail`: O(n) additions. `sum`'s `[head, ...rest]` makes it O(n²) in copies;
  both are O(n) in stack depth — the reason they can't scale.
- `sumDeep`: O(total nodes) time, O(max nesting depth) stack.
- `sumSafe`: O(n) time, **O(1)** stack depth. That's the payoff.

## What interviewers probe next

- *"`sumTail` is tail-recursive — why does it still overflow?"* — Because V8 doesn't
  implement proper tail calls; the frame is not reused. Only Safari/JSC ships PTC. In
  Node you must trampoline or iterate to be stack-safe.
- *"Turn the trampoline into chunked recursion."* — `sumSafe(arr, i = 0, acc = 0)`:
  base case `i >= arr.length → acc`; otherwise sum `arr[i .. i+CHUNK]` in a bounded loop
  and `return sumSafe(arr, i + CHUNK, acc + chunkSum)`. Depth drops by a factor of CHUNK.
- *"Why is `sum` O(n²)?"* — `[head, ...rest]` allocates and copies a fresh `rest` array
  (length n-1, n-2, …) on every frame. Passing an index instead of spreading fixes it.
- *"Would iterating be better?"* — For a flat sum, yes — a single `for` loop is O(n) time,
  O(1) space, no stack risk. The recursive variants exist to teach the shapes; `sumSafe`
  is what you reach for when a genuinely recursive algorithm must run on deep input.
