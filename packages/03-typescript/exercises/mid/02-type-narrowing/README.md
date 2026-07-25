# 02 — Type Narrowing

**Difficulty**: Mid · **Time box**: 30 min · **Topics**: user-defined type guards, `unknown`, `NonNullable`, exhaustiveness, `assertNever`

## Statement

Narrowing is how TypeScript turns a wide type (`unknown`, a union) into the concrete
one you actually have in hand. Write the building blocks: a few type guards, an
exhaustiveness helper, and a function that describes a union by narrowing it member
by member.

Implement:

```ts
function isString(x: unknown): x is string
function isNumber(x: unknown): x is number
function isDefined<T>(x: T): x is NonNullable<T>
function assertNever(x: never): never
function describe(x: string | number | Date): string
```

## Requirements

1. **`isString` / `isNumber`** are type guards over `unknown`. In the truthy branch of
   `if (isString(x))`, `x` narrows to `string`.
2. **`isDefined`** narrows away `null` and `undefined` only — `isDefined(0)` and
   `isDefined('')` are `true`. In the truthy branch, `string | null | undefined`
   narrows to `string`. Its type predicate is `x is NonNullable<T>`.
3. **`assertNever`** accepts `never` and always throws. It exists to make a
   non-exhaustive `switch` a **compile-time** error: in the `default` branch of a
   complete switch, the scrutinee is `never` and the call type-checks; add a case and
   forget to handle it and the call stops compiling.
4. **`describe`** returns `"string of length <n>"` for strings, `"number <n.nn>"`
   (two decimals) for numbers, and `"date <ISO>"` for dates — chosen by narrowing.

## Edge cases you must handle

- `isDefined` keeps falsy-but-defined values (`0`, `''`, `false`)
- `describe('')` → `"string of length 0"`; `describe(0)` → `"number 0.00"`
- `assertNever` throws if it is ever actually reached at runtime

## Constraints

- No external libraries. Strict TS must pass.
- No casts inside the guard bodies or in `describe`.

## Example

```ts
const values: Array<number | null | undefined> = [0, null, 1, undefined]
values.filter(isDefined) // [0, 1] : number[]

describe(3.14159) // "number 3.14"

type Color = 'red' | 'green'
function label(c: Color): string {
  switch (c) {
    case 'red': return 'r'
    case 'green': return 'g'
    default: return assertNever(c) // compiles only while the switch is exhaustive
  }
}
```

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/02-type-narrowing`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/02-type-narrowing`
