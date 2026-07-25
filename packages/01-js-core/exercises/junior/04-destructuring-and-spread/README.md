# 04 — Destructuring & spread

**Difficulty**: junior · **Time box**: 20 min · **Topics**: array/object destructuring, rest elements, spread, immutable merge

**Feeds**: `mid/02-object-utils` (pick/omit/merge/getPath build directly on these).

## Statement

Four tiny functions that pull values apart with **destructuring** and put them back together
with **spread** — never mutating the input. These two features are the everyday grammar of
the mid tier; make them automatic here. Implement all four in `src/index.js` (or delete the
`// @unsolved` line from `src/index.ts` to solve in TypeScript).

## Requirements

- **`swap(pair)`** — given a two-element array `[a, b]`, return a NEW `[b, a]`.
- **`mergeConfig(defaults, overrides)`** — return a NEW object with both objects' keys; on a
  collision the value from `overrides` wins.
- **`head(arr)`** — the first element, or `undefined` if `arr` is empty.
- **`rest(arr)`** — a NEW array of every element except the first (empty or single-element
  input → `[]`).

## Constraints

- **Do not mutate any input** — no in-place swap, no `Object.assign(defaults, …)`, no
  `arr.shift()`. Return fresh values.
- Use destructuring and spread, not index math or loops.
- Plain modern JS (ESM), no external libraries.

## Example

```js
swap([1, 2])                              // → [2, 1]
mergeConfig({ a: 1, b: 2 }, { b: 9 })     // → { a: 1, b: 9 }   (overrides wins b)
head([10, 20, 30])                        // → 10
head([])                                  // → undefined
rest([10, 20, 30])                        // → [20, 30]
rest([10])                                // → []

const original = [1, 2]
swap(original)
original                                  // → [1, 2]   (unchanged)
```

## What NOT to do

- Don't swap in place (`[pair[0], pair[1]] = [pair[1], pair[0]]` mutates the caller's array).
- Don't merge with `Object.assign(defaults, overrides)` — that writes into `defaults`. Use a
  fresh target (`{ ...defaults, ...overrides }`).
- Don't reach for `arr.slice(1)` for `rest` if the point is to practice a rest element — a
  destructuring `[, ...tail]` is what this exercise is teaching (slice is fine to *know*, but
  try the pattern).

<details>
<summary>Hint 1 — swap without a temp</summary>

Array destructuring names both elements at once: `const [a, b] = pair`. Now return them in
a new array literal in the other order.
</details>

<details>
<summary>Hint 2 — which spread wins?</summary>

In `{ ...defaults, ...overrides }`, keys are written left to right, so the **last** spread's
keys overwrite earlier ones. Put the winner last.
</details>

<details>
<summary>Hint 3 — everything after the first</summary>

A rest element in a destructuring pattern collects the tail: `const [, ...tail] = arr`. The
leading comma skips the first slot. `tail` is a brand-new array.
</details>

## Run

- `pnpm vitest run packages/01-js-core/exercises/junior/04-destructuring-and-spread` — your work.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/junior/04-destructuring-and-spread` verifies the reference.

## Solve in JavaScript or TypeScript

Delete the `// @unsolved` line from the file you pick (`src/index.js` or `src/index.ts`) and
leave it in the other. See CONVENTIONS.md.
