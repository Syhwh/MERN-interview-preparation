# 02 — Primitives and Inference

**Difficulty**: junior · **Time box**: 25 min · **Topics**: primitive types, literal types, `let` vs `const` inference, `const` type parameters, `typeof` narrowing

## Statement

TypeScript infers a type for every value, and *how* it infers depends on context.
`const x = 'dark'` infers the literal type `'dark'`; `let x = 'dark'` widens to
`string`. This exercise makes that difference concrete and asks you to pick the
right primitive types for a few small functions.

The return types are already written for you — that is plumbing. You supply the
**parameter types** (replace the `unknown` placeholders), plus one piece of
inference control, then write each body.

Produce exactly these signatures:

```ts
function asConst<const T>(value: T): T
function describe(x: string | number | boolean): string
function pluralize(word: string, count: number): string
```

## Requirements

1. **`asConst`** — returns its argument unchanged, but with a **`const` type
   parameter** (`<const T>`) so the literal type is preserved. `asConst('dark')` is
   typed `'dark'`, not `string`; `asConst(42)` is typed `42`.
2. **`describe`** — the parameter is the primitive union `string | number |
   boolean`. Narrow it with `typeof` and return `"string: <x>"`, `"number: <x>"`,
   or `"boolean: <x>"`.
3. **`pluralize`** — takes a `string` word and a `number` count. Returns
   `"<count> <word>"`, appending `s` to the word unless the count is exactly `1`.

## Constraints

- No `any`. The type-level tests fail if a value is typed `any`.
- No type assertions (`as`), including `as const` — the `const` type parameter is
  how you preserve the literal here.
- Leave the given return types as they are; supply the parameter types.

## Example

```ts
asConst('dark') // value 'dark', type 'dark' (not string)
asConst(42) // value 42, type 42

describe('hi') // "string: hi"
describe(0) // "number: 0"
describe(false) // "boolean: false"

pluralize('cat', 1) // "1 cat"
pluralize('cat', 2) // "2 cats"
pluralize('cat', 0) // "0 cats"
```

## What NOT to do

- Don't leave a parameter as `unknown` — you would then have to narrow it before
  every use, and the type tests expect the concrete primitive type.
- Don't reach for `any`. It silences the checker and the `not.toBeAny()` guards
  will fail.
- Don't drop the `const` on `asConst`'s type parameter — without it the literal
  widens to `string`/`number` and the literal-preservation test fails.
- Don't use `||` to choose the plural (`count === 1 ? word : word + 's'` is the
  intent); think about what each count should produce.

**Feeds**: mid/05-readonly-and-const

## Hints

<details>
<summary>What is a "literal type" and why does `const` matter?</summary>

`'dark'` is a *value*; `'dark'` is also a *type* — the type of exactly that one
string. A `const` declaration infers the literal type; `let` widens it to `string`
because a `let` can be reassigned. A `const` type parameter (`<const T>`) makes a
function infer its argument the same way a `const` declaration would.
</details>

<details>
<summary>How do I narrow the primitive union in `describe`?</summary>

`typeof x === 'string'` narrows `x` to `string` inside that branch; likewise
`'number'` and `'boolean'`. After ruling out string and number, the only remaining
member is `boolean`, so no further check is needed.
</details>

<details>
<summary>How should `pluralize` decide singular vs plural?</summary>

Only a count of exactly `1` is singular. Everything else — `0`, `2`, `3`, … — is
plural. A conditional inside a template literal reads cleanly:
`` `${count} ${count === 1 ? word : `${word}s`}` ``.
</details>
