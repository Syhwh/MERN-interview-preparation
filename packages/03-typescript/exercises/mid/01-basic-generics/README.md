# 01 — Basic Generics

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: generics, type inference, `T | undefined`, generic classes

## Statement

Generics are how you write one function that works for every element type without
reaching for `any`. This is the warm-up: a handful of tiny, universally-useful
helpers plus one generic container, all typed so the compiler tracks the element
type through every call.

Implement:

```ts
function identity<T>(x: T): T
function first<T>(arr: readonly T[]): T | undefined
function last<T>(arr: readonly T[]): T | undefined

class Stack<T> {
  push(item: T): void
  pop(): T | undefined
  peek(): T | undefined
  size(): number
}
```

## Requirements

1. **`identity`** returns its argument unchanged. `identity(42)` has type `number`,
   `identity('x' as const)` has type `'x'` — the type parameter, not `unknown`.
2. **`first` / `last`** return the element at the ends of the array, or `undefined`
   when the array is empty. They accept `readonly T[]` and never mutate it.
3. **`Stack<T>`** is a last-in-first-out container. `push` adds to the top, `pop`
   removes and returns the top (`undefined` when empty), `peek` returns the top
   without removing it (`undefined` when empty), `size` returns the current count.
4. Each `Stack` instance owns its state — two stacks never share storage.

## Edge cases you must handle

- `first([])` / `last([])` → `undefined`, no throw
- `pop()` / `peek()` on an empty stack → `undefined`
- `peek()` leaves the stack unchanged (same value, same size on repeat calls)
- Two independent `Stack` instances keep separate contents

## Constraints

- No external libraries. Strict TS (`noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`) must pass.
- Store stack state on the instance, never in module scope.
- Do not mutate the arrays passed to `first` / `last`.

## Example

```ts
first([10, 20, 30]) // 10 : number | undefined
last([]) // undefined

const s = new Stack<number>()
s.push(1)
s.push(2)
s.peek() // 2
s.pop() // 2
s.size() // 1
```

## What a strong answer looks like

- Lets `noUncheckedIndexedAccess` do the work: `arr[0]` is already `T | undefined`,
  so the `| undefined` in the signature is the truth, not a manual length guard
- Keeps `Stack` state in a private field (`#items`) instead of a public array a
  caller could reach into and corrupt
- Uses `readonly T[]` for read-only inputs, signalling (and enforcing) no mutation
- Doesn't over-annotate: the generic flows from the call site, no explicit type
  arguments needed at the call

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/01-basic-generics` — runs the
  runtime tests (`test/basic-generics.test.ts`) and the type-level tests
  (`test/basic-generics.test-d.ts`) via the `#ex/mid/01-basic-generics` alias.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/01-basic-generics`
  verifies the reference (the alias flips to `solution/`).
