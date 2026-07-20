# Solution notes — Array Transforms

## Approach

Five small pure functions, each picking the idiomatic tool:

- `sumBy` is a fold → `reduce`.
- `countBy` tallies into a `Map`, then materializes a plain object via `defineProperty`.
  Keys come from `String(fn(el))` so booleans, numbers, and strings all collapse to object
  keys the way the contract promises.
- `maxBy` is a single-pass scan tracking the best element and its projected value. A
  strict `>` comparison means the first element wins ties — no sort, no extra array — plus
  one explicit rule so a `NaN` incumbent can be displaced.
- `pluck` is a straight `map`.
- `sortByKey` copies the array (`[...arr]`) before `sort`, because `sort` mutates in
  place. Unordered values are partitioned out first; direction is a `±1` sign multiplied
  into the remaining comparator result.

## Key decisions & tradeoffs

- **Stability via the comparator, not reverse.** For `desc` we flip the comparator's
  sign rather than sorting ascending and reversing — reversing would break the stability
  guarantee for equal keys. `Array.prototype.sort` has been spec-guaranteed stable since
  ES2019, so we lean on it instead of decorate-sort-undecorate.
- **`maxBy` returns the element, not the projected value.** Callers usually want the
  record, and they can project it themselves if they only need the number.
- **`maxBy` treats `NaN` as never-the-max.** `value > bestValue` is false whenever either
  side is `NaN`, so `maxBy([{v: NaN}, {v: 5}], x => x.v)` would return the `NaN` record
  while the same data in the other order returns `5` — an order-dependent answer, the
  worst kind of bug to debug. An explicit `Number.isNaN(bestValue) && !Number.isNaN(value)`
  displacement makes the first real value take over; all-`NaN` falls back to the first
  element, consistent with the empty/tie rules.
- **`countBy` tallies in a `Map`, not on the result object.** The obvious
  `counts[key] = (counts[key] ?? 0) + 1` on a plain `{}` reads through the prototype
  chain, and `??` is not the guard it looks like — an inherited `constructor` is a
  *function*, not nullish, so the fold yields
  `"function Object() { [native code] }1"` instead of `1`. `'__proto__'` fails differently
  and worse: the inherited setter rejects the write, so the tally silently vanishes. A
  `Map` has neither problem. `Object.create(null)` is the other good answer; a `Map`
  additionally keeps the *public* return type a plain, JSON-friendly object, which is what
  the contract promises.
- **`sortByKey` partitions unordered values before comparing.** `undefined < x` and
  `undefined > x` are both false, so the naive comparator returns `0` — "equal". That makes
  it non-transitive (`3 ≈ undefined`, `undefined ≈ 1`, but `3 > 1`), which violates
  `sort`'s precondition. The consequence is not "the `undefined`s land somewhere odd" but
  "the whole array may come back unsorted", exactly what V8 does with
  `[{n:3},{},{n:1},{n:2}]`. `NaN` has the identical failure mode. Both sink to the end, and
  the direction sign is deliberately *not* applied to that branch — `NULLS LAST` in both
  directions, matching SQL and `Array.prototype.sort`'s own handling of `undefined`.

## Complexity

- `sumBy`, `countBy`, `maxBy`, `pluck`: O(n).
- `sortByKey`: O(n log n) time, O(n) extra space for the copy.

## What interviewers probe next

- *"Why copy before sorting?"* — `sort` mutates; a pure helper must not surprise the
  caller by reordering their array. The copy is the whole point.
- *"What breaks if you reverse for `desc`?"* — Stability. Two records with equal keys
  come back in reversed relative order. Flipping the comparator sign preserves it.
- *"`countBy` with a key like `'constructor'`?"* — The prototype-chain question. Name all
  three failure shapes: inherited *data* keys read back as garbage, `??`/`||` don't guard
  because a function isn't nullish, and `'__proto__'` drops the write entirely. Then name
  the three fixes (`Map`, `Object.create(null)`, `defineProperty`) and when each fits.
- *"Your comparator returns `0` for `undefined` — what's wrong with that?"* — It claims
  equality it can't honor, so the comparator stops being a total order. `sort` is allowed
  to do anything with an inconsistent comparator; in practice V8 returns the input
  untouched. The fix is to partition, not to patch the comparison.
- *"Why doesn't `desc` flip where the missing keys go?"* — Sorting direction is about the
  *values*; absence isn't a value. Users reading a table expect the blanks to stay parked
  at the bottom when they toggle a column. SQL made the same call with `NULLS LAST`.
