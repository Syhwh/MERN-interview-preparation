# Solution notes — Generic Collections

## Approach

Each helper is a single pass with the type-level work concentrated in the signature;
the bodies stay boring on purpose.

- **`pick`** — iterate `keys`, copy only when `key in Object(obj)`. The presence check
  does double duty: it keeps absent optional properties absent (no `undefined`
  placeholder — the thing `exactOptionalPropertyTypes` exists to police), and it makes
  the generic write `result[key] = obj[key]` a `T[K]`-to-`T[K]` assignment the compiler
  accepts. `in` (not a truthiness read) distinguishes "absent" from "present but
  `undefined`", and works for symbol keys. One cast total: `{} as Pick<T, K>` at the
  construction site, because an empty literal only satisfies `Pick<T, K>` after the loop.
- **`groupBy` / `keyBy`** — accumulate into an object created with
  `Object.create(null)`. On a default-prototype object, `result['__proto__'] = [...]`
  doesn't create a property at all — it hits the `Object.prototype.__proto__` setter
  and rewires the accumulator's prototype. Null-prototype objects have no such setter,
  so every `PropertyKey` behaves uniformly. `keyBy`'s last-wins is a plain overwrite in
  source order — no conditional needed.
- **`partition`** — two output arrays, one ternary push per element. The narrowing
  lives entirely in the overloads: guard overload first (more specific), boolean
  overload second, and a loose implementation signature that both collapse onto.

## Key decisions & tradeoffs

- **`Partial<Record<K, V>>` as the return type** is the honest one: `Record<K, V>`
  claims every key of `K` is populated, which is false the moment `K` is a union or
  `string`. `Partial` forces callers through the same `| undefined` gate that
  `noUncheckedIndexedAccess` applies to raw index signatures — the type and the runtime
  agree.
- **`Object.create(null)` vs `Map`** — a `Map` sidesteps prototype pollution entirely
  and would be the right call for arbitrary-key caches, but the stated contract is a
  record (spreadable, JSON-serializable, destructurable). Null-prototype objects keep
  that contract while closing the `__proto__` hole. Tradeoff worth naming: the result
  has no `hasOwnProperty` method of its own — callers should use `Object.hasOwn`.
- **`Exclude<T, S>` for partition's second side** is only exact when `T` is a union
  that `S` cleanly subtracts from (e.g. `string | number` minus `string`). For guards
  like `x is Positive` over `number`, `Exclude<number, Positive>` stays `number` —
  the type-level subtraction is best-effort, and a senior candidate should say so.
- **`key in Object(obj)` includes inherited properties** — deliberate: `keyof T`
  includes inherited members, and picking a getter from a class instance should work.
  `Object(obj)` boxes primitives so `pick(42 as ..., [...])` can't throw on `in`.

## Complexity

- All four helpers: O(n) time over `items`/`keys`, O(1) work per element, O(n) output
  space. No intermediate copies, no re-scans.

## What interviewers probe next

- *"Why does `groupBy` return `Partial<Record<K, T[]>>` instead of `Record<K, T[]>`?"*
  — Because `Record` lies for union/wide keys: `groups.even` may genuinely be absent.
  `Partial` makes the compiler enforce the `undefined` check the runtime already implies.
- *"What breaks if you build the result on `{}` instead of `Object.create(null)`?"* —
  A `'__proto__'` group key silently replaces the accumulator's prototype instead of
  creating a bucket: data loss plus a pollution vector if the object is later merged.
- *"Why two overloads for `partition` instead of one signature?"* — A single signature
  can't express "narrow if the predicate is a guard, otherwise don't". Overload order
  matters: TS takes the first match, so the guard overload must come first.
- *"Could `pick`'s cast be avoided?"* — You can build via
  `Object.fromEntries(...)`, but its return type is `{ [k: string]: T }`-shaped and
  loses symbol keys — you'd cast anyway, with worse runtime semantics. One localized
  cast at the construction site is the idiomatic floor for incremental object building.
