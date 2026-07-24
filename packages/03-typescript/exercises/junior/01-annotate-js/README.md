# 01 — Annotate the JavaScript

**Difficulty**: junior · **Time box**: 20 min · **Topics**: parameter types, return types, object shapes, union return types

## Statement

You are handed three functions that behave like plain JavaScript — they have no
real types yet. Your job is to **read each value's shape and annotate it**: give
every parameter a type and give every function an explicit return type, then fill
in the one-line body.

The stub types the parameters as `unknown` only so the file compiles. `unknown` is
a placeholder, not the answer — replace it with the precise type each value has.

Produce exactly these signatures:

```ts
function add(a: number, b: number): number
function formatUser(user: { name: string; age: number }): string
function firstOrNull(items: number[]): number | null
```

## Requirements

1. **`add`** — takes two `number`s, returns their sum as a `number`.
2. **`formatUser`** — takes a record with a `name: string` and an `age: number`,
   returns the string `"<name> (<age>)"`.
3. **`firstOrNull`** — takes a `number[]`, returns the first element, or `null`
   when the array is empty. The return type is the union `number | null` because
   both outcomes really happen — an empty array must yield `null`, not `undefined`.

## Constraints

- No `any`. The type-level tests fail if a value ends up typed as `any`.
- No type assertions (`as`), no `!`. Annotate honestly; don't launder types.
- Give every function an **explicit** return type — do not rely on inference.

## Example

```ts
add(2, 3) // => 5
formatUser({ name: 'Ada', age: 36 }) // => "Ada (36)"
firstOrNull([10, 20, 30]) // => 10
firstOrNull([]) // => null
firstOrNull([0, 1]) // => 0   (a falsy-but-present element is not null)
```

## What NOT to do

- Don't leave the parameters as `unknown` — that pushes the untyped-ness around
  instead of fixing it, and the body won't compile once you use the values.
- Don't reach for `any` to make an error disappear; `any` switches type-checking
  off for that value and the tests will catch it.
- Don't return `undefined` for the empty array — the contract says `null`.
- Don't skip the return-type annotation. Writing it down is the exercise.

**Feeds**: mid/04-function-types

## Hints

<details>
<summary>Where do the parameter types come from?</summary>

Look at how each function is *called* in the Example. `add(2, 3)` passes numbers.
`formatUser({ name: 'Ada', age: 36 })` passes an object with a `name` and an `age`.
The parameter type is just the shape of the argument written down.
</details>

<details>
<summary>How do I write the object parameter?</summary>

An inline object type mirrors the value: `(user: { name: string; age: number })`.
Each property gets its own type, separated by `;` or `,`.
</details>

<details>
<summary>Why is the return type `number | null` and how do I produce it?</summary>

Two different things can come back, so the type is a union of both. Pull the first
element out (`const [first] = items`) — under this project's strict settings that is
`number | undefined` — then coalesce the missing case to `null`: `first ?? null`.
</details>
