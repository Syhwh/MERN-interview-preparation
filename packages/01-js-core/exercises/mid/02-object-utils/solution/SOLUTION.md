# Solution notes — Object Utils

## Approach

- A shared `define(target, key, value)` helper performs **every** write, so no helper ever
  uses `target[key] = value` (see the prototype-pollution note below).
- `pick` iterates the requested keys and copies only those that are **own and enumerable**,
  so a missing key is skipped entirely rather than set to `undefined`, and neither
  inherited nor non-enumerable keys sneak in.
- `omit` walks `Object.keys(obj)` (own enumerable string keys) and skips anything in a
  `Set` of the drop list — the `Set` keeps the membership test O(1).
- `shallowMerge` filters out nullish args, then copies each one's `Object.keys` into a
  fresh object, later writes overwriting earlier ones.
- `getPath` splits once and walks segment by segment, requiring an own property at each
  step and bailing to `fallback` the instant the current value is nullish or the segment
  misses. A final `=== undefined` check maps a missing leaf to the fallback too.
- `mapValues` rebuilds from `Object.entries`, calling `fn(value, key)` per entry.

## Key decisions & tradeoffs

- **`hasOwnProperty.call` over `key in obj`.** `in` walks the prototype chain, so
  `pick(obj, ['toString'])` would falsely copy an inherited method. The own-property
  check is the correctness boundary the tests probe.
- **`defineProperty` over assignment — the prototype-pollution guard.** `JSON.parse` can
  produce an object with an *own* `"__proto__"` key (an object literal cannot; it sets the
  prototype instead). Copying that key with `result.__proto__ = value` — which is what both
  plain assignment and `Object.assign` do, since both route through `[[Set]]` — invokes the
  accessor inherited from `Object.prototype` and repoints the result's prototype to
  attacker-controlled data. `Object.defineProperty` always creates an own data property, so
  the key survives as inert data. This is why `shallowMerge` hand-rolls its copy loop
  instead of delegating to `Object.assign`.
- **`getPath` checks own-ness at every segment, not just nullishness.** Bare bracket
  access reads through the prototype chain, so `getPath({}, 'toString')` would hand back a
  function and `'__proto__.constructor.prototype'` would walk straight out of the input and
  hand a caller a write handle to `Object.prototype`. Own-ness is required; *enumerability*
  deliberately is not, so `items.length` still reads.
- **Own enumerable string keys, uniformly.** The naive mix (`hasOwnProperty` in `pick`,
  `Object.keys` in `omit`, `Object.assign` in `shallowMerge`) disagrees in two places:
  `pick` would copy non-enumerable own props that `omit` drops, and `shallowMerge` would
  carry symbol keys that `mapValues` discards. A utility belt whose members disagree about
  what "a property" means is a bug generator; all five now share one rule.
- **`getPath` returns `fallback` for an `undefined` leaf, but `null` passes through.**
  `undefined` reads as "absent", which is what a default is for; `null` is an explicit
  value a caller chose to store. Falsy leaves (`0`, `''`, `false`) are likewise real values
  — the `=== undefined` check exists precisely so `value || fallback` bugs can't creep in.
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
  the `!= null` filter passes them through; `Object.keys` on a primitive yields nothing
  (except string indices), so they contribute no entries rather than throwing.
- *"Walk me through `Object.assign({}, JSON.parse(body))`."* — The prototype-pollution
  question, asked sideways. Name the `__proto__` accessor, the `[[Set]]` vs
  `[[DefineOwnProperty]]` distinction, and where user-controlled JSON reaches a merge in a
  real app (config defaults, `req.body` over defaults, deep-merge libraries — CVE-2019-10744
  in lodash is the canonical case).
- *"Should the result have a null prototype?"* — `Object.create(null)` sidesteps the whole
  accessor problem and is the right call for a lookup map. The tradeoff: the result loses
  `hasOwnProperty`/`toString`, breaks `instanceof Object`, and prints differently — surprising
  for a general-purpose helper whose output callers treat as a plain object.
