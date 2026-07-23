# 01 — Generic Collections

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: generics, inference, overloads, user-defined type guards, noUncheckedIndexedAccess

## Statement

Every codebase grows a `utils/collections.ts`, and most of them lie: `groupBy` returns
`Record<string, T[]>` so every lookup pretends it can't be `undefined`, `pick` is typed
`(obj: any, keys: string[]) => any`, and `partition` throws away the narrowing the
predicate just proved. Under this repo's compiler flags (`noUncheckedIndexedAccess`,
`exactOptionalPropertyTypes`) those lies stop compiling — which is the point.

Implement four collection helpers whose types tell the truth:

```ts
function pick<T, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K>

function groupBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Partial<Record<K, T[]>>

function keyBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Partial<Record<K, T>>

function partition<T, S extends T>(
  items: readonly T[],
  predicate: (item: T) => item is S,
): [S[], Exclude<T, S>[]]
function partition<T>(
  items: readonly T[],
  predicate: (item: T) => boolean,
): [T[], T[]]
```

## Requirements

1. **`pick`** copies the requested keys onto a fresh object. A key whose property is
   absent at runtime (e.g. an optional property that was never set) is **omitted** from
   the result — never written as an `undefined` placeholder. Symbol keys work. The
   inferred return type for `pick(user, ['id', 'name'])` is `Pick<typeof user, 'id' | 'name'>`,
   and optional/readonly modifiers survive.
2. **`groupBy`** buckets items by the key the callback returns, preserving source order
   inside each bucket. The callback receives `(item, index)`. The return type is
   `Partial<Record<K, T[]>>` — *Partial* on purpose: with `noUncheckedIndexedAccess`
   semantics, a bucket you never filled must read as `T[] | undefined`. When the
   callback returns a literal union (`'even' | 'odd'`), the record is keyed by exactly
   that union.
3. **`keyBy`** maps each key to a single item; on duplicate keys the **last item wins**.
   Same callback shape and `Partial` honesty as `groupBy`.
4. **`partition`** splits in a single pass, preserving relative order on both sides.
   With a type-guard predicate the tuple narrows to `[S[], Exclude<T, S>[]]`; with a
   plain boolean predicate both sides stay `[T[], T[]]` (overloads).
5. No `any` in any signature or body — at most one localized, commented cast per
   function where the type system cannot follow incremental object construction.

## Edge cases you must handle

- Empty `items` (and empty `keys` for `pick`) → empty results, no throw
- `pick`: an optional property that is absent → key not present on the result (`Object.hasOwn` is `false`)
- `pick`: duplicate keys in the `keys` array (idempotent)
- `pick`: symbol keys are copied
- `pick` never mutates its input
- `groupBy`: a key of `'__proto__'` must become an **own** property of the result — no prototype pollution, no silently vanishing bucket
- `keyBy`: duplicate keys → last item wins
- `partition`: predicate matches everything / matches nothing

## Constraints

- No external libraries. Strict TS — the package tsconfig (with `noUncheckedIndexedAccess`
  and `exactOptionalPropertyTypes`) must pass on your implementation.
- Single pass over `items` per helper — O(n) with O(1) work per element.
- Return fresh objects/arrays; never mutate inputs.

## Example

```ts
const user = { id: 7, name: 'ada', admin: true }
pick(user, ['id', 'name']) // { id: 7, name: 'ada' } : { id: number; name: string }

const groups = groupBy([1, 2, 3, 4], (n) => (n % 2 === 0 ? 'even' : 'odd'))
// { odd: [1, 3], even: [2, 4] } : Partial<Record<'even' | 'odd', number[]>>
groups.even?.length // 2 — the `?.` is forced by the type, and that's correct

const [strings, numbers] = partition(
  ['a', 1, 'b'] as Array<string | number>,
  (x): x is string => typeof x === 'string',
) // strings: string[], numbers: number[]
```

## What a senior answer looks like

- Reaches for `Partial<Record<K, ...>>` and can say *why*: a fixed-key `Record` claims
  every key exists, which `noUncheckedIndexedAccess` exists to prevent
- Builds `groupBy`/`keyBy` results on `Object.create(null)` (or guards otherwise) so a
  `'__proto__'` key can't walk up the prototype chain
- `pick` checks presence before copying instead of blindly assigning `undefined` —
  and can explain how `exactOptionalPropertyTypes` makes the blind copy a type error
  waiting to happen
- Knows overload ordering matters (guard overload first) and why the implementation
  signature is looser than both public overloads
- Exactly one commented cast per function at the construction site — not `as any`
  sprinkled through the body

## Run

- `pnpm vitest run packages/03-typescript/exercises/senior/01-generic-collections` — runs the
  runtime tests (`test/generic-collections.test.ts`) and the type-level tests
  (`test/generic-collections.test-d.ts`); both import your code via the
  `#ex/01-generic-collections` alias.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/senior/01-generic-collections`
  verifies the reference (the alias flips to `solution/`).
