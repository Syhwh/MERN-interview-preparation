# 04 — Function Types

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: function type aliases, generic callbacks, overloads, implementation signatures

## Statement

Functions are values with types too. Model two reusable function shapes — a Node-style
callback and an event handler — and write an **overloaded** parser whose return type is
`Date` for either a string or a number input.

```ts
type Callback<T> = (err: Error | null, value?: T) => void
type EventHandler<T> = (event: T) => void

function parseInput(x: string): Date
function parseInput(x: number): Date
```

## Requirements

1. **`Callback<T>`** is a function type `(err: Error | null, value?: T) => void`. On
   failure it is called with an `Error`; on success with `(null, value)`. `value` is
   optional (a failure carries none).
2. **`EventHandler<T>`** is `(event: T) => void` — one payload in, nothing out.
3. **`parseInput`** is overloaded: `(x: string): Date` and `(x: number): Date`. A string
   is parsed via the `Date` string parser; a number is epoch milliseconds. Only `string`
   and `number` are accepted — `parseInput(true)` must not compile.
4. An input that cannot represent a valid date (an unparseable string, `NaN`) **throws**
   rather than returning an `Invalid Date`.

## Edge cases you must handle

- `parseInput('not-a-date')` → throws
- `parseInput(Number.NaN)` → throws
- `parseInput(0)` → the Unix epoch (`getTime() === 0`), not a throw

## Constraints

- No external libraries. Strict TS must pass.
- Two public overload signatures + one (private) implementation signature — the
  implementation signature is not callable from outside.
- Validate the parse result; never hand back an `Invalid Date`.

## Example

```ts
const onDone: Callback<number> = (err, value) => {
  if (err) return console.error(err)
  console.log(value) // number | undefined
}

parseInput('2020-06-15T00:00:00.000Z') // Date
parseInput(0) // Date at the Unix epoch
// parseInput(true) // ✗ does not compile
```

## What a strong answer looks like

- Writes the overload signatures separately from the implementation signature, and can
  explain why the implementation signature (`string | number`) is not part of the
  public API
- Types `value` as optional in `Callback` and knows that makes it `T | undefined` at the
  call site — the caller must handle the missing-value case
- Guards the parse with `Number.isNaN(date.getTime())` instead of trusting `new Date`,
  which returns an `Invalid Date` object rather than throwing
- Doesn't reach for `any` in the callback type — the generic carries the value type
  through to the handler

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/04-function-types`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/04-function-types`
