# Solution notes — Object Utils

## Approach

- `pick` iterates the requested keys and copies only those that pass an **own-property**
  check (`hasOwnProperty.call`), so a missing key is skipped entirely rather than set to
  `undefined`, and inherited keys never sneak in.
- `omit` walks `Object.keys(obj)` (own enumerable keys) and skips anything in a `Set` of
  the drop list — the `Set` keeps the membership test O(1).
- `shallowMerge` filters out nullish args, then hands the rest to `Object.assign({}, ...)`
  which already implements "later wins, own enumerable props only".
- `getPath` splits once and walks segment by segment, bailing to `fallback` the instant
  the current value is nullish. A final `=== undefined` check maps a missing leaf to the
  fallback too.
- `mapValues` rebuilds from `Object.entries`, calling `fn(value, key)` per entry.

## Key decisions & tradeoffs

- **`hasOwnProperty.call` over `key in obj`.** `in` walks the prototype chain, so
  `pick(obj, ['toString'])` would falsely copy an inherited method. The own-property
  check is the correctness boundary the tests probe.
- **`getPath` returns `fallback` for a nullish leaf, not just a missing branch.** Reading
  `a.b` where `b` is explicitly `undefined` yields the fallback — consistent and what
  callers expect from a "default" parameter. (A stricter variant might distinguish
  "present but undefined"; the contract here does not.)
- **Shallow, not deep.** These are copy-the-top-level helpers. Nested objects are shared
  by reference — documented and intentional; deep clone is a different tool.

## Complexity

- `pick`: O(keys). `omit`: O(own keys). `shallowMerge`: O(total entries).
- `getPath`: O(depth). `mapValues`: O(own keys).

## What interviewers probe next

- *"Why `hasOwnProperty` and not `in`?"* — Prototype chain. `in` would leak inherited
  keys; the whole point of these helpers is own-property fidelity.
- *"`getPath` on an array index like `'items.0.name'`?"* — Works, because bracket access
  on arrays accepts string indices. Path parsing that supports `[0]` syntax is the next
  increment.
- *"What if `shallowMerge` gets `0` or `''` as an argument?"* — Those aren't nullish, so
  the `!= null` filter keeps them out of trouble only for `null`/`undefined`; a primitive
  arg would just contribute no own keys via `Object.assign`.
