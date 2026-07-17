# Solution notes — Keyof and Lookup

## Approach

- **`getProp`** — `return obj[key]`. With `K extends keyof T`, `obj[key]` is the
  indexed-access type `T[K]`: the exact value type for that key. One signature covers
  every property because the return type is computed from `K`.
- **`pluck`** — `arr.map((item) => item[key])`. Each read is `T[K]`, so `map` yields
  `T[K][]`.
- **`hasKey`** — `Object.hasOwn(Object(obj), key)` with the predicate `key is keyof T`.
  `Object(obj)` boxes primitives so the check never throws; `Object.hasOwn` checks own
  properties only.

## Key decisions & tradeoffs

- **`K extends keyof T` over a `string` parameter** — the constraint is what rejects
  `getProp(user, 'email')` at compile time and what makes the return type `T[K]` instead
  of a widened `T[keyof T]`. A `string` parameter would force a cast on the result and
  lose exactly the safety the helper is for.
- **`Object.hasOwn` over the `in` operator** — `in` walks the prototype chain, so
  `hasKey(obj, 'toString')` would be `true` and then narrow `key` to `keyof T` for a key
  that isn't really the object's own data. Since the guard exists to gate a subsequent
  index read, own-property semantics are the safe default. `Object.hasOwn` also sidesteps
  the `obj.hasOwnProperty` footgun on null-prototype objects.
- **`Object(obj)` boxing** — lets `hasKey` accept any `T` (including primitives) without a
  runtime throw, keeping the generic honest.

## Complexity

- `getProp` and `hasKey` are O(1); `pluck` is O(n) over the array.

## What interviewers probe next

- *"Why does one `getProp` signature return `number` for `id` and `string` for `name`?"*
  — The return type is `T[K]`, an indexed-access type resolved per call from the literal
  key `K`. It's not a union; it's the specific property's type.
- *"What does `hasKey`'s predicate buy you?"* — It converts an untrusted `PropertyKey`
  (say, from user input or `Object.keys`) into a `keyof T`, so you can index `obj` with it
  without a cast and without `noUncheckedIndexedAccess` complaints.
- *"`in` vs `Object.hasOwn` in the guard?"* — `in` includes inherited members, which would
  let the guard vouch for prototype keys. `Object.hasOwn` restricts the narrowing to the
  object's own properties — the ones you actually mean to index.
