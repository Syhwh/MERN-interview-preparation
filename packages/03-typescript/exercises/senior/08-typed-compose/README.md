# 08 — Typed Compose

**Difficulty**: Staff-adjacent · **Time box**: 90 min · **Topics**: variadic overloads, generic inference chains, recursive conditional types, thenable unwrapping

## Statement

Composition utilities (`pipe`, `flow`) are trivial to write and brutal to *type*: the
output of each function must flow into the next as the input, inferred, through an
arbitrary-length chain — with a compile error the moment two adjacent functions don't
line up. You are building the typed core a functional-utilities library would ship,
plus the async variant and the `Awaited`-from-scratch type it depends on.

Implement four things:

1. `pipe(value, ...fns)` — **data-first**: `pipe(x, f, g, h)` applies left-to-right
   and returns `h(g(f(x)))`, fully inferred through **up to 8** functions.
2. `flow(...fns)` — **point-free**: returns a function that pipes its argument through
   the chain left-to-right, same inference bar (the first function may be variadic).
3. `type MyAwaited<T>` — recursive thenable unwrapping implemented **from scratch**
   (no `Awaited`): unwraps nested promises, handles custom thenables, passes
   non-thenables through unchanged.
4. `pipeAsync(value, ...fns)` — like `pipe`, but any function may return a value **or**
   a promise; each step receives the awaited output of the previous one, and the whole
   thing returns `Promise<MyAwaited<LastReturn>>`.

## Requirements

1. `pipe`:
   - `pipe(x)` returns `x` (identity, no functions).
   - Each function's parameter type must match the previous function's return type;
     a mid-chain mismatch is a **compile error**.
   - The return type is the last function's return type, inferred — not `unknown`.
2. `flow`:
   - `flow()` is the identity function.
   - `flow(f, g, h)` returns `(...args) => h(g(f(...args)))` with the first
     function's parameters preserved and the last function's return inferred.
3. `MyAwaited<T>`:
   - `MyAwaited<Promise<string>>` is `string`; `MyAwaited<Promise<Promise<number>>>`
     is `number`; `MyAwaited<boolean>` is `boolean`.
   - A custom thenable `{ then(cb: (v: X) => ...): ... }` unwraps to `MyAwaited<X>`.
   - Mirrors the classic type-challenges cases (including the `T extends null | undefined`
     passthrough).
4. `pipeAsync`:
   - Runs steps **in order**, awaiting each result before calling the next (mixed
     sync/async chains work).
   - Return type is always `Promise<MyAwaited<LastReturn>>`.
   - A rejection (thrown or returned) from any step propagates to the returned promise
     and short-circuits the rest.

## Edge cases you must handle

- `pipe(value)` and `flow()` with no functions — identity behavior, correct types
- A chain where function *k* returns the wrong type for function *k+1* → `@ts-expect-error`
- `MyAwaited` of a non-thenable, of a nested promise, and of a thenable whose `then`
  has an unusual signature
- `pipeAsync` mixing sync and async steps (`x => x + 1` next to `async x => x * 2`)
- `pipeAsync` where a middle step rejects — later steps must not run
- `pipeAsync` where the last step returns a plain value — result still a `Promise`

## Constraints

- No external libraries. `pipe`/`flow`/`pipeAsync` may use variadic overloads or a
  recursive type; the inference bar (mismatch rejection, no `unknown` leaking) is
  what's graded, not the technique.
- `MyAwaited` must be written from scratch — using the built-in `Awaited` is not
  allowed for it (`pipeAsync`'s runtime may `await`; the *type* must be `MyAwaited`).
- Strict TS. Any `any` needed for variadic plumbing must be confined to the
  overload/implementation internals and must not surface in inferred result types.

## Example

```ts
const len = pipe(
  '  hello  ',
  (s) => s.trim(),
  (s) => s.length,
  (n) => n * 2,
) // number, === 10

const process = flow(
  (s: string) => s.split(','),
  (parts) => parts.map(Number),
  (nums) => nums.reduce((a, b) => a + b, 0),
) // (s: string) => number

const total = await pipeAsync(
  '/orders',
  (url) => fetch(url),          // Promise<Response>
  (res) => res.json(),          // Promise<unknown>
  (data) => (data as number[]).length, // number
) // Promise<number>
```

## What a senior answer looks like

- Overload sets (or a recursive helper) that infer each intermediate type variable,
  so `pipe`/`flow` reject a mismatched link *at the call site*, not with a downstream
  `unknown`
- `MyAwaited` reads like the spec: `null | undefined` passthrough, then structural
  match on `{ then(onfulfilled: infer F) }`, recursing on `F`'s value parameter — no
  reliance on the built-in
- `pipeAsync`'s result typed as `Promise<MyAwaited<Last>>` and its runtime a simple
  `for … of await` loop — sequencing correct, no `Promise.all` where order matters
- Variadic `any` sequestered to the implementation signature; the public overloads
  and inferred results are `any`-free
- Identity/empty cases handled deliberately at both the type and runtime level

## Run

- `pnpm vitest run packages/03-typescript/exercises/senior/08-typed-compose` — your
  implementation (`test/typed-compose.test.ts` runs the runtime suite;
  `test/typed-compose.test-d.ts` typechecks the inference chains and `MyAwaited`).
- Tests import from `#ex/08-typed-compose` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/senior/08-typed-compose`
  verifies the reference.
