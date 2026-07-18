# 13 — Map Usage

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: Map, insertion order, keying by any value, grouping

## Statement

The plain object is JavaScript's reflex for "a bunch of keyed things", but it quietly
coerces every key to a string, has no clean size, and mixes your data with inherited
prototype keys. `Map` fixes all three: any value can be a key, insertion order is
guaranteed, and `size` is O(1). This exercise is a set of everyday `Map` utilities that
lean on exactly those properties.

Implement four functions that build and transform `Map`s.

## Requirements

1. `wordFrequency(text)` — returns a `Map<string, number>` counting how often each word
   appears. Words are matched case-insensitively (lowercase the text) as runs of letters
   and digits (`/[a-z0-9]+/g` after lowercasing). Keys appear in first-seen order.
   - Only ASCII `[a-z0-9]` count as word characters: digits are included (`abc123` is one
     token), and any other code point — punctuation, whitespace, **and non-ASCII letters**
     — acts as a separator (`café` tokenizes to `caf`; the `é` breaks the run). Keys are
     always strings.
   - Because it returns a real `Map`, a word like `constructor` (which shadows an
     `Object.prototype` property) is counted correctly — a plain-object accumulator would
     seed it with the inherited value and corrupt the count.
2. `groupByToMap(arr, keyFn)` — returns a `Map` from `keyFn(element)` to the array of
   elements that produced it. Keys are inserted in first-seen order; elements within a
   group keep their original order.
3. `invertMap(map)` — returns a new `Map` with keys and values swapped. When several keys
   map to the same value, the **last** one wins (documented).
4. `mergeMaps(...maps)` — returns a new `Map` combining all inputs; on a key collision a
   **later** map's value wins. Insertion order follows first-seen keys.

## Edge cases you must handle

- Empty inputs: `wordFrequency('')` → empty Map, `groupByToMap([], fn)` → empty Map,
  `mergeMaps()` → empty Map.
- Non-string keys survive: `groupByToMap` / `invertMap` / `mergeMaps` must handle number
  and object keys without stringifying them (the whole reason to use a `Map`).
- `groupByToMap` keys follow `Map`'s `SameValueZero` semantics — every element whose
  `keyFn` returns `NaN` lands in the same group.
- Insertion order is preserved everywhere.
- `invertMap` with duplicate values: the last key encountered wins.
- `mergeMaps`: a later map overrides an earlier map's value but does **not** reorder the
  key (it keeps its first-seen position).

## Constraints

- No external libraries. Plain modern JS (ESM).
- Return real `Map` instances, not plain objects.
- Do not stringify keys — rely on `Map`'s native keying.

## Example

```js
wordFrequency('The cat the CAT sat')
// Map { 'the' => 2, 'cat' => 2, 'sat' => 1 }

groupByToMap([1, 2, 3, 4], (n) => (n % 2 === 0 ? 'even' : 'odd'))
// Map { 'odd' => [1, 3], 'even' => [2, 4] }

invertMap(new Map([['a', 1], ['b', 2]]))
// Map { 1 => 'a', 2 => 'b' }

mergeMaps(new Map([['a', 1]]), new Map([['a', 9], ['b', 2]]))
// Map { 'a' => 9, 'b' => 2 }
```

## What a strong answer looks like

- Reaches for `Map` deliberately because keys may be numbers or objects and insertion
  order matters — and can say why a plain object would break both.
- Builds counts/groups with `map.get(key) ?? default` rather than `has` + `get`
  double-lookups where it reads cleanly.
- Preserves order by never re-inserting an existing key (updating a value in place keeps
  its position; `set` on an existing key does not move it).
- Documents the last-wins tie-break for `invertMap` instead of leaving it implicit.
- Uses a single regex + lowercase for tokenization rather than fragile `split(' ')`.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/13-map-usage` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/13-map-usage` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
