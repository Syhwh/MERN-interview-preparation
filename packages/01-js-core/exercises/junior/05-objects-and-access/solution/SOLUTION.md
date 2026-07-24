# Solution notes — Objects and Access

## Approach

Each helper reaches for the one idiomatic tool for its job, rather than hand-rolled guards:

- `getName` → `obj?.name`: optional chaining reads `name` only when `obj` exists, else
  `undefined`.
- `safeCity` → `user?.address?.city`: the chain stops at the first `null`/`undefined` link,
  so a missing `address` yields `undefined` instead of throwing.
- `entries` → `Object.entries(obj)`: the built-in that produces `[[key, value], ...]`.
- `hasKey` → `Object.hasOwn(obj, k)`: the own-property check, `true` even when the value is
  `undefined`, `false` for inherited keys.

## Key decisions

- **Optional chaining replaces defensive `&&` ladders.** `user?.address?.city` is both
  shorter and more correct than `user && user.address && user.address.city` — and unlike a
  bare `user.address.city`, it does not throw the moment a link is absent.
- **`Object.hasOwn` over `in` and over `!== undefined`.** `in` reports inherited keys
  (`'toString' in {}` is `true`), and `obj[k] !== undefined` wrongly answers `false` when a
  key's value really is `undefined`. `Object.hasOwn` answers exactly "does this object own
  this key" — nothing more, nothing less.
- **`entries` returns a value, not a view.** `Object.entries` gives a fresh array you can
  `map`/`filter`/spread, which is why object work so often starts by converting to entries.

## Complexity

All four are O(1) except `entries`, which is O(n) in the number of own keys — it must visit
each key once to build the pairs.

## What interviewers probe next

- *"Difference between `Object.hasOwn(o, k)`, `k in o`, and `o.hasOwnProperty(k)`?"* —
  `hasOwn` and `hasOwnProperty` are own-only; `in` includes inherited keys. `hasOwn` is the
  safe modern form because `o.hasOwnProperty` breaks on objects made with
  `Object.create(null)` (no prototype) or when the method is shadowed by an own key.
- *"What does `a?.b` do differently from `a.b`?"* — If `a` is `null`/`undefined`, `a?.b` is
  `undefined`; `a.b` throws. If `a` is anything else, they behave the same.
- *"When does `?.` NOT save you?"* — It only guards the link to its left. `user.address.city`
  written with a single `?.` in the wrong spot still throws; each link that can be missing
  needs its own `?.`.
