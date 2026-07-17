# Solution notes — Array Transforms

## Approach

Five small pure functions, each picking the idiomatic tool:

- `sumBy` / `countBy` are folds → `reduce`. `countBy` seeds a `{}` accumulator and keys
  by `String(fn(el))` so booleans, numbers, and strings all collapse to object keys the
  way the contract promises.
- `maxBy` is a single-pass scan tracking the best element and its projected value. A
  strict `>` comparison means the first element wins ties — no sort, no extra array.
- `pluck` is a straight `map`.
- `sortByKey` copies the array (`[...arr]`) before `sort`, because `sort` mutates in
  place. Direction is a `±1` sign multiplied into the comparator result.

## Key decisions & tradeoffs

- **Stability via the comparator, not reverse.** For `desc` we flip the comparator's
  sign rather than sorting ascending and reversing — reversing would break the stability
  guarantee for equal keys. `Array.prototype.sort` has been spec-guaranteed stable since
  ES2019, so we lean on it instead of decorate-sort-undecorate.
- **`maxBy` returns the element, not the projected value.** Callers usually want the
  record, and they can project it themselves if they only need the number.
- **`countBy` returns a plain `{}`.** Simple and JSON-friendly. `Object.create(null)`
  would avoid prototype-key collisions (`'toString'`), a reasonable senior upgrade, but
  the contract asks for a plain object and the tests use ordinary keys.

## Complexity

- `sumBy`, `countBy`, `maxBy`, `pluck`: O(n).
- `sortByKey`: O(n log n) time, O(n) extra space for the copy.

## What interviewers probe next

- *"Why copy before sorting?"* — `sort` mutates; a pure helper must not surprise the
  caller by reordering their array. The copy is the whole point.
- *"What breaks if you reverse for `desc`?"* — Stability. Two records with equal keys
  come back in reversed relative order. Flipping the comparator sign preserves it.
- *"`countBy` with a key like `'constructor'`?"* — A plain `{}` inherits those from
  `Object.prototype`; `Object.create(null)` sidesteps it. Worth naming as the hardened
  version.
