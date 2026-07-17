# Solution notes — Map Usage

## Approach

Every function here exists because a plain object would get the semantics subtly wrong.
`Map` gives three guarantees the object can't: arbitrary key types (numbers and objects
stay themselves instead of collapsing to strings), guaranteed insertion order, and O(1)
`size`.

- **`wordFrequency`** lowercases once, tokenizes with a single `/[a-z0-9]+/g` match
  (falling back to `[]` when there are no matches), and accumulates with
  `counts.set(w, (counts.get(w) ?? 0) + 1)`. Re-`set`ting an existing key updates the
  value in place without moving it, so first-seen order holds.
- **`groupByToMap`** looks the bucket up once per element; a missing bucket is created
  with the element, an existing one is pushed to. That single `get` avoids the
  `has`-then-`get` double lookup and preserves both key order and within-group order.
- **`invertMap`** iterates and `set`s `value → key`. Later writes overwrite earlier ones,
  which is exactly the documented "last key wins" rule for duplicate values.
- **`mergeMaps`** copies each map left to right into a fresh `Map`. A later map's value
  overwrites an earlier one, but because the key already exists, `set` updates in place —
  the key keeps its first-seen position.

## Key decisions & tradeoffs

- **`Map` over `{}`**: the tests deliberately use number and object keys. `{}` would
  coerce `1` and `'1'` to the same slot and can't key by object identity at all. `Map`
  also can't be polluted by prototype keys (`__proto__`, `constructor`).
- **`?? 0` vs `|| 0`**: for counts they're equivalent (no count is ever the falsy `0`
  before increment), but `??` is the honest "only when absent" operator and generalizes
  to values that can legitimately be `0`/`''`/`false`.
- **Not re-inserting on update**: relying on `set`'s in-place update is what keeps order
  stable. Deleting and re-setting would move the key to the end — a classic bug.
- **Last-wins tie-breaks documented**: both `invertMap` and `mergeMaps` make a choice on
  collisions; stating it (and testing it) beats leaving it to chance.

## Complexity

- All four are O(n) over their inputs (n = words / elements / entries). `wordFrequency`
  is O(length of text) for the regex scan. Space is O(distinct keys).

## What interviewers probe next

- *"Why `Map` and not a plain object here?"* — Non-string keys, guaranteed iteration
  order, O(1) size, and immunity to prototype-pollution keys.
- *"Does `set` on an existing key change iteration order?"* — No; it updates the value in
  place. Only a brand-new key is appended. That's the invariant the order tests rely on.
- *"How would you make `groupByToMap` return sorted groups?"* — Sort each bucket after the
  pass, or insert with a comparator; note it changes complexity to O(n log n).
- *"What about `Object.groupBy` / `Map.groupBy`?"* — Newer built-ins do exactly this;
  worth mentioning as the modern one-liner while showing you can hand-roll it.
