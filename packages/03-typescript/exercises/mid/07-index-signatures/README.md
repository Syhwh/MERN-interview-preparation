# 07 — Index Signatures

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: index signatures, `Record`, `noUncheckedIndexedAccess`, dictionaries

## Statement

Dictionaries — objects used as string-keyed maps — are everywhere, and their types lie
by default: reading a missing key hands you a value the type says is present. Under
`noUncheckedIndexedAccess` that read is honestly `T | undefined`. Build a small
dictionary toolkit that respects it.

```ts
type Dictionary<T> = Record<string, T>

function countBy<T>(items: readonly T[], keyFn: (item: T) => string): Record<string, number>
function safeGet<T>(dict: Record<string, T>, key: string): T | undefined
```

## Requirements

1. **`Dictionary<T>`** is the alias `Record<string, T>` — a string-keyed record.
2. **`countBy`** returns a record from each key (produced by `keyFn`) to the number of
   items that mapped to it. Source order doesn't matter; totals do.
3. **`safeGet`** reads `dict[key]` and returns `T | undefined`. The `undefined` is not
   optional decoration — indexing under `noUncheckedIndexedAccess` genuinely may miss.

## Edge cases you must handle

- `countBy([])` → `{}`
- `safeGet(dict, 'missing')` → `undefined`
- `safeGet` returns a **stored falsy value** (`0`, `''`, `false`) rather than treating it
  as absent

## Constraints

- No external libraries. Strict TS must pass.
- `countBy` must seed a new key correctly (the first increment starts from `0`, and the
  index read is `number | undefined`).
- Don't defeat `noUncheckedIndexedAccess` with a non-null assertion (`dict[key]!`).

## Example

```ts
countBy(['a', 'bb', 'c'], (s) => String(s.length)) // { '1': 2, '2': 1 }

const scores: Dictionary<number> = { ada: 10 }
safeGet(scores, 'ada') // 10 : number | undefined
safeGet(scores, 'bob') // undefined
```

## What a strong answer looks like

- Treats a dictionary read as `T | undefined` and threads that through, rather than
  asserting the value away with `!`
- Seeds `countBy` with `counts[key] ?? 0`, distinguishing "seen zero times" from a
  stored falsy value — and knows `??` (not `||`) is the right operator
- Can articulate why `Record<string, T>` and an index signature `{ [k: string]: T }` are
  the same thing, and when a `Map` would be the better container (non-string keys,
  frequent deletion, size tracking)
- Returns a genuinely missing key as `undefined` instead of throwing — the "safe" in
  `safeGet`

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/07-index-signatures`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/07-index-signatures`
