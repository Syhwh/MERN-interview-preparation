# 04 — Typeof Narrowing

**Difficulty**: junior · **Time box**: 25 min · **Topics**: union types, `typeof` narrowing, truthiness/`=== null`, control-flow analysis

## Statement

A union type like `string | number` says "one of these, but I don't know which yet."
Before you can call `.toUpperCase()` (a string method) or `.toFixed()` (a number method),
you have to prove to the compiler *which* member you're holding. That proof is called
**narrowing**, and the everyday tool for it is `typeof`.

Write three small functions. Each takes a union and returns a result computed **per
member** — and the only way to reach each branch's methods is to narrow the union first.
No casts: a correct `typeof` check tells TypeScript everything it needs.

Implement:

```ts
function format(x: string | number): string
function lengthOf(x: string | unknown[]): number
function describeValue(x: string | number | null): string
```

## Requirements

1. **`format`** — if `x` is a `string`, return it upper-cased (`x.toUpperCase()`); if it
   is a `number`, return it with exactly two decimals (`x.toFixed(2)`). Narrow with
   `typeof x === 'string'`.
2. **`lengthOf`** — for a `string`, return the length **after trimming** surrounding
   whitespace (`x.trim().length`); for an array, return the element count (`x.length`).
   `.trim()` exists only on `string`, so you *must* narrow before calling it.
3. **`describeValue`** — return `"nothing"` for `null`, `"string: <x>"` for a string, and
   `"number: <x>"` for a number. Narrow `null` away first, then split string from number
   with `typeof`.

## Constraints

- No external libraries. Strict TS must pass.
- No `any`.
- No `as` casts — narrowing is the whole point; a cast skips it.
- No `!` non-null assertions.

## Example

```ts
format('hello')      // "HELLO"
format(3.14159)      // "3.14"

lengthOf('  hi  ')   // 2  (trimmed)
lengthOf([1, 2, 3])  // 3

describeValue(null)  // "nothing"
describeValue('')    // "string: "   (the empty string is a value, not null)
describeValue(0)     // "number: 0"  (0 is a value, not null)
```

## What NOT to do

- **Don't cast** to reach a method: `(x as string).toUpperCase()` compiles but defeats
  the exercise — and crashes if `x` was actually a number. Narrow instead.
- **Don't use a truthiness check to remove `null`** in `describeValue` if it also removes
  a real value: `if (x)` treats `''` and `0` as absent and would report them as
  `"nothing"`. Use `x === null` (or `x == null`) so falsy-but-present values survive.
- **Don't reach for `any`** to silence a "method does not exist on number" error — that
  error is TypeScript telling you the branch isn't narrowed yet.

**Feeds**: mid/02-type-narrowing (type guards, `NonNullable`, exhaustive `switch`).

<details>
<summary>Hint 1 — what "narrowing" buys you</summary>

Inside `if (typeof x === 'string') { ... }`, TypeScript *knows* `x` is a `string` in that
block, so every string method is available with no cast. Outside that block (the `else` or
the code after a `return`), the string possibility is gone and `x` is the remaining type.
</details>

<details>
<summary>Hint 2 — order matters for the nullable case</summary>

In `describeValue`, deal with `null` first. Once `if (x === null) return 'nothing'` has
returned, the compiler removes `null` from `x`'s type for the rest of the function, so
`typeof x === 'string'` then splits the leftover `string | number` cleanly.
</details>

<details>
<summary>Hint 3 — `typeof`, `Array.isArray`, and `in`</summary>

`typeof` distinguishes primitives (`'string'`, `'number'`, `'boolean'`, …). For objects
you'd reach for `Array.isArray(x)` (arrays) or the `in` operator (`'foo' in x`) to check
for a property. These functions only need `typeof` and a `null` check — but knowing the
family of narrowing tools is what mid/02 builds on.
</details>

## Run

- `pnpm vitest run packages/03-typescript/exercises/junior/04-typeof-narrowing`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/junior/04-typeof-narrowing`
