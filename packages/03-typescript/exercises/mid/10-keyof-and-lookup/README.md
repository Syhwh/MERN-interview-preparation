# 10 — Keyof and Lookup

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: `keyof`, indexed access (`T[K]`), generic constraints, key type guards

## Statement

`keyof` and indexed-access types (`T[K]`) are how you write property accessors that stay
type-safe for any object shape: pass a real key, get back exactly that property's type;
pass a key that doesn't exist and it won't compile. Implement three such helpers.

```ts
function getProp<T, K extends keyof T>(obj: T, key: K): T[K]
function pluck<T, K extends keyof T>(arr: readonly T[], key: K): T[K][]
function hasKey<T>(obj: T, key: PropertyKey): key is keyof T
```

## Requirements

1. **`getProp`** returns `obj[key]` typed as `T[K]` — `getProp(user, 'id')` is a
   `number`, `getProp(user, 'name')` is a `string`. A key not on `T` is a compile error.
2. **`pluck`** maps an array to one property of each element, returning `T[K][]`.
3. **`hasKey`** is a type guard: it checks whether `key` is an **own** property of `obj`,
   and narrows `key` from `PropertyKey` to `keyof T` in the truthy branch — so an unknown
   key can be validated and then used to index the object safely.

## Edge cases you must handle

- `pluck` of an empty array → `[]`
- `hasKey` returns `false` for inherited (non-own) properties like `toString`
- `getProp` reads falsy values (`0`, `''`, `false`) correctly — it's a lookup, not a
  truthiness check

## Constraints

- No external libraries. Strict TS must pass.
- Constrain the key parameter with `K extends keyof T` — don't accept `string` and cast.
- `hasKey` checks own properties only (`Object.hasOwn`), and must work when `obj` is not
  a plain object literal.

## Example

```ts
const user = { id: 1, name: 'Ada' }
getProp(user, 'name') // 'Ada' : string
// getProp(user, 'email') // ✗ does not compile

pluck([{ id: 1 }, { id: 2 }], 'id') // [1, 2] : number[]

const key: PropertyKey = someInput
if (hasKey(user, key)) {
  getProp(user, key) // key is now 'id' | 'name'
}
```

## What a strong answer looks like

- Constrains the key with `K extends keyof T` so both the accepted keys and the return
  type follow the object — no `string` parameter, no `as` on the result
- Knows `T[K]` is the indexed-access type and can explain why `getProp(user, 'id')`
  returns `number` while `getProp(user, 'name')` returns `string` from one signature
- Writes `hasKey` as a `key is keyof T` guard and uses it to turn an untrusted
  `PropertyKey` into something safe to index with
- Uses `Object.hasOwn` (own-property, no prototype walk) rather than `in`, and can say
  why that matters for a guard that gates indexing

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/10-keyof-and-lookup`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/10-keyof-and-lookup`
