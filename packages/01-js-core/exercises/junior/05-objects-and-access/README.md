# 05 — Objects and Access

**Difficulty**: junior · **Time box**: 20 min · **Topics**: property access, dot vs bracket, optional chaining, Object.entries/keys, own vs inherited properties

## Statement

Objects are how JavaScript carries structured data, and most day-to-day bugs around them
come from *access*: reading a field that is one level too deep off a value that turned out
to be `undefined` (`Cannot read properties of undefined`), or asking "does this object have
that key?" and accidentally getting a `true` for an inherited key like `toString`.

This exercise drills the safe-access toolkit: optional chaining (`?.`), `Object.entries`,
and the own-property check. Implement four small helpers.

## Signatures

```js
getName(obj)      // → obj.name, or undefined if obj is null/undefined or has no name
safeCity(user)    // → user.address.city, or undefined if any link is missing
entries(obj)      // → array of [key, value] pairs, e.g. [['a', 1], ['b', 2]]
hasKey(obj, k)    // → true only if k is obj's OWN property (not inherited)
```

## Constraints

- `getName` and `safeCity` must **never throw** on a missing link — a missing object or a
  missing `address` yields `undefined`, not an error. Use optional chaining (`?.`).
- `hasKey` reports **own** properties only. `hasKey({}, 'toString')` is `false` even though
  `'toString' in {}` is `true`.
- `hasKey` is `true` when the key exists even if its value is `undefined`
  (`hasKey({ a: undefined }, 'a')` → `true`).
- `entries` returns a real array of the object's own enumerable string-keyed properties
  (the kind you can `map`/`filter`); inherited properties are excluded.
- `hasKey` must also work for objects with no prototype.
- No external libraries. Plain modern JS (ESM).

## Example

```js
getName({ name: 'Ada' })              // → 'Ada'
getName({ role: 'dev' })              // → undefined  (no name field)
getName(null)                         // → undefined  (does NOT throw)

safeCity({ address: { city: 'Paris' } }) // → 'Paris'
safeCity({ name: 'Ada' })                // → undefined  (no address)
safeCity(undefined)                      // → undefined  (does NOT throw)

entries({ a: 1, b: 2 })               // → [['a', 1], ['b', 2]]
entries({})                           // → []

hasKey({ a: 1 }, 'a')                 // → true
hasKey({ a: undefined }, 'a')         // → true   (key exists, value is undefined)
hasKey({ a: 1 }, 'b')                 // → false
hasKey({}, 'toString')                // → false  (inherited, not own)
```

## What NOT to do

- Don't guard by hand with long `if (obj && obj.address && ...)` chains — that is exactly
  what `?.` replaces here.
- Don't use `k in obj` for `hasKey`: `in` also returns `true` for inherited keys like
  `toString`, so it fails the own-property requirement.
- Don't use `obj[k] !== undefined` for `hasKey`: that is `false` for a key whose value is
  genuinely `undefined`, which is the wrong answer.
- Don't hand-roll a `for...in` loop to build `entries` — there is a single built-in for it.

## Hints

<details>
<summary>Hint 1 — reading a field safely</summary>

`obj?.name` reads `name` only when `obj` is not `null`/`undefined`; otherwise the whole
expression is `undefined`. You can chain it: `user?.address?.city` stops at the first
missing link.
</details>

<details>
<summary>Hint 2 — pairs out of an object</summary>

`Object.entries(obj)` returns `[[key, value], ...]` in the object's own key order — a fresh
array you can iterate. (`Object.keys` and `Object.values` are its siblings.)
</details>

<details>
<summary>Hint 3 — own vs inherited keys</summary>

`Object.hasOwn(obj, k)` is the modern own-property check: `true` only when the object
itself carries `k`, `false` for inherited keys and for keys it does not have. It is `true`
even when the stored value is `undefined`.
</details>

## Feeds

**Feeds**: mid/02-object-utils

## Run

- `pnpm vitest run packages/01-js-core/exercises/junior/05-objects-and-access` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/junior/05-objects-and-access` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
