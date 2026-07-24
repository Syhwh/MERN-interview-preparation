# 08 — Equality and Coercion

**Difficulty**: junior · **Time box**: 25 min · **Topics**: == vs ===, coercion, truthiness, NaN, ±0, SameValueZero

## Statement

JavaScript has more than one notion of "equal", and picking the wrong one is a rich source
of bugs. `==` coerces its operands before comparing (`1 == '1'` is `true`); `===` does not
(`1 === '1'` is `false`); and both say `NaN` is not equal to itself. Truthiness adds another
trap: `0`, `false`, and `''` are all falsy, so a naive `if (!x)` "empty check" wrongly
rejects the perfectly valid values `0` and `false`.

This exercise makes those rules explicit. Implement three helpers that each encode one
precise comparison so the semantics are visible rather than accidental.

## Signatures

```js
areSame(a, b)          // → SameValueZero: like ===, but NaN equals NaN; +0 equals -0
isBlank(x)             // → true for null/undefined/''/whitespace; false for 0 and false
strictVsLoose(a, b)    // → { loose: a == b, strict: a === b }
```

## Requirements

1. `areSame(a, b)` implements **SameValueZero**: it agrees with `===` on every ordinary
   value, but `areSame(NaN, NaN)` is `true`, and `areSame(0, -0)` is `true`. It does **not**
   coerce across types — `areSame(1, '1')` is `false`.
2. `isBlank(x)` is `true` for `null`, `undefined`, `''`, and any string that is only
   whitespace; `false` for everything else — crucially including `0` and `false`.
3. `strictVsLoose(a, b)` returns `{ loose, strict }` where `loose` is `a == b` and `strict`
   is `a === b`, exposing exactly where coercion changes the answer.

## Edge cases you must handle

- `areSame(NaN, NaN)` → `true` (the case `===` gets "wrong").
- `areSame(0, -0)` → `true`.
- `areSame(1, '1')`, `areSame(0, false)`, `areSame(null, undefined)` → `false` (no coercion).
- `isBlank(0)` and `isBlank(false)` → `false` (falsy but not blank).
- `isBlank('   ')` → `true` (whitespace-only).
- `strictVsLoose(null, undefined)` → `{ loose: true, strict: false }`.
- `strictVsLoose(NaN, NaN)` → `{ loose: false, strict: false }`.

## Constraints

- `areSame` must not use `==` (loose equality) — it is strict-with-a-NaN-fix, not loose.
- `isBlank` must not collapse to `!x`: that would wrongly report `0` and `false` as blank.
- No external libraries (no `Object.is`-free rule needed, but you may reason about it). Plain
  modern JS (ESM).

## Example

```js
areSame(1, 1)            // → true
areSame(NaN, NaN)        // → true    (=== would say false)
areSame(0, -0)           // → true
areSame(1, '1')          // → false   (no coercion)

isBlank(null)            // → true
isBlank('   ')           // → true
isBlank(0)               // → false   (falsy, but not blank)
isBlank('hi')            // → false

strictVsLoose(1, '1')        // → { loose: true,  strict: false }
strictVsLoose(null, undefined) // → { loose: true,  strict: false }
strictVsLoose(1, 2)          // → { loose: false, strict: false }
```

## What NOT to do

- Don't write `isBlank` as `return !x` — `!0` and `!false` are `true`, so it would call `0`
  and `false` blank. They are falsy, not blank.
- Don't use `a == b` inside `areSame` — loose equality would make `areSame(0, false)` true,
  which is wrong.
- Don't special-case `strictVsLoose` — it is literally the two operators reported side by
  side; the value is in *seeing* the difference.

## Hints

<details>
<summary>Hint 1 — the NaN trick</summary>

`NaN` is the only value in the language not equal to itself: `x !== x` is `true` **only**
when `x` is `NaN`. So you can detect "both are NaN" with `a !== a && b !== b`, and fold that
into `a === b || (a !== a && b !== b)`.
</details>

<details>
<summary>Hint 2 — one check for null and undefined</summary>

`x == null` is `true` for exactly `null` and `undefined` (and nothing else). It is the one
spot where loose equality earns its place — a compact stand-in for
`x === null || x === undefined`.
</details>

<details>
<summary>Hint 3 — whitespace-only strings</summary>

Guard the string case with `typeof x === 'string'`, then `x.trim() === ''` is `true` for
both `''` and strings that are only spaces/tabs/newlines. Every non-string, non-nullish
value falls through to `false`.
</details>

## Feeds

**Feeds**: mid/06-flatten-and-count

## Run

- `pnpm vitest run packages/01-js-core/exercises/junior/08-equality-and-coercion` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/junior/08-equality-and-coercion` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
