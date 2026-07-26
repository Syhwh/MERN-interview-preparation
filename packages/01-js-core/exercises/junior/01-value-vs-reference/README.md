# 01 — Value vs Reference

**Difficulty**: junior · **Time box**: 20 min · **Topics**: value vs reference, immutability, copy-don't-mutate, spread

## Statement

In JavaScript, numbers, strings, and booleans are copied *by value* — but objects and
arrays are held *by reference*. `const b = a` does not copy the object; it makes `b` point
at the **same** object, so `b.x = 1` also changes `a.x`. That single fact is behind a huge
share of "why did my other variable change?" bugs.

The cure is a habit: to change an object or array, build a **new** one from the old and
change that — never edit the value the caller handed you. Implement three helpers that all
follow this rule.

## Signatures

```js
withUpdatedField(obj, key, value) // → a new object like obj but with obj[key] === value
appended(arr, item)               // → a new array like arr with item added at the end
removedAt(arr, index)             // → a new array like arr with the element at index removed
```

## Constraints

- **Do not mutate the inputs.** `obj`, `arr` must be exactly the same after the call as
  before it. No `obj[key] = ...`, no `arr.push(...)`, no `arr.splice(...)`, no `arr.sort()`.
- Each function must return a **new** reference (not the same object/array that came in).
- `removedAt` with an `index` below `0` or at least `arr.length` returns an unchanged
  copy (no error).
- No external libraries. Plain modern JS (ESM).

## Example

```js
const user = { name: 'Ada', role: 'dev' }
withUpdatedField(user, 'role', 'lead') // → { name: 'Ada', role: 'lead' }
user                                    // → { name: 'Ada', role: 'dev' }   (unchanged!)

appended([1, 2], 3)                     // → [1, 2, 3]
appended([], 'first')                   // → ['first']

removedAt(['a', 'b', 'c'], 1)           // → ['a', 'c']
removedAt(['a', 'b', 'c'], 0)           // → ['b', 'c']
removedAt([1, 2, 3], 9)                 // → [1, 2, 3]   (index out of range → copy)
```

## What NOT to do

- Don't assign onto the input: `obj[key] = value; return obj` mutates the caller's object.
- Don't use `push`/`splice`/`sort` — they change the array in place.
- Don't return the input array/object unchanged; callers rely on getting a fresh value.
- Don't reach for a library — spread (`{...obj}`, `[...arr]`) and `filter` are enough.

## Hints

<details>
<summary>Hint 1 — how do I copy an object or array?</summary>

The spread syntax makes a shallow copy: `{ ...obj }` is a new object with the same fields,
`[ ...arr ]` is a new array with the same elements. Start from a copy, then change it.
</details>

<details>
<summary>Hint 2 — updating / appending</summary>

`{ ...obj, [key]: value }` copies every field of `obj`, then sets `key` last (which wins).
`[ ...arr, item ]` copies every element, then adds `item` at the end.
</details>

<details>
<summary>Hint 3 — removing without mutating</summary>

`Array.prototype.filter` returns a **new** array. Keep every element whose *position* is
not the one you want to drop: `arr.filter((_, i) => i !== index)`.
</details>

## Feeds

**Feeds**: mid/01-array-transforms, mid/02-object-utils

## Run

- `pnpm vitest run packages/01-js-core/exercises/junior/01-value-vs-reference` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/junior/01-value-vs-reference` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
