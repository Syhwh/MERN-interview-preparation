# 05 — Strict Null Handling

**Difficulty**: junior · **Time box**: 25 min · **Topics**: `strictNullChecks`, optional params, optional chaining `?.`, nullish coalescing `??`, `noUncheckedIndexedAccess`

## Statement

Under strict null checking, `undefined` and `null` are not lurking inside every type — they
are their own values you have to account for. That is a feature: the compiler forces you to
decide what happens when a value is missing. The tools for doing that cleanly are optional
chaining (`?.`), nullish coalescing (`??`), and optional parameters — none of which need
the `!` non-null assertion (which just tells the compiler "trust me", the opposite of the
lesson).

Implement:

```ts
function safeUpper(s?: string): string
function orDefault<T>(x: T | null | undefined, fallback: T): T
function pluck<T>(obj: Record<string, T>, key: string): T | undefined
```

## Requirements

1. **`safeUpper`** — `s` is an **optional** parameter (type `string | undefined`). Return
   the string upper-cased, or `''` when `s` is absent. Use `s?.toUpperCase() ?? ''`.
2. **`orDefault`** — return `x`, or `fallback` when `x` is `null`/`undefined`. Use `??`,
   which defaults **only** on nullish values. A present `0`, `''`, or `false` must be
   returned as-is.
3. **`pluck`** — read `obj[key]`. Under `noUncheckedIndexedAccess` that index read is
   `T | undefined` (the key might not exist), so the return type is `T | undefined`.
   Return the read directly; do not assert the value is present.

## Constraints

- No external libraries. Strict TS must pass.
- No `any`.
- No `!` non-null assertions — `?.`, `??`, and honest `| undefined` return types cover
  every case here.
- In `orDefault`, no `||` — it defaults on any falsy value, not just nullish ones.

## Example

```ts
safeUpper('hi')       // "HI"
safeUpper()           // ""          (no argument)
safeUpper(undefined)  // ""

orDefault('x', 'd')   // "x"
orDefault(null, 'd')  // "d"
orDefault(0, 99)      // 0           (0 is present, not nullish)
orDefault('', 'd')    // ""          (empty string is present)

pluck({ a: 1 }, 'a')       // 1
pluck({ a: 1 }, 'missing') // undefined
pluck({ a: 0 }, 'a')       // 0        (stored falsy value survives)
```

## What NOT to do

- **Don't use `!`** to silence `undefined`: `obj[key]!` or `s!.toUpperCase()` claims the
  value is present when the whole point is that it might not be. It defers the crash to
  runtime.
- **Don't use `||` for defaults** when a falsy value is legitimate: `x || fallback` turns
  a real `0`/`''`/`false` into the fallback. `??` is the null-aware version.
- **Don't widen to `any`** to make an "object is possibly undefined" error disappear — that
  error is the strict-null system doing its job.

**Feeds**: mid/07-index-signatures (`safeGet`, `Record`, `noUncheckedIndexedAccess`), and
the narrowing work in mid/02-type-narrowing.

<details>
<summary>Hint 1 — `?.` then `??`</summary>

`s?.toUpperCase()` is `string | undefined`: it produces the upper-cased string when `s`
exists and `undefined` when it doesn't. Chain `?? ''` onto that to turn the `undefined`
case into the empty-string default in one expression.
</details>

<details>
<summary>Hint 2 — `??` vs `||`</summary>

`a ?? b` uses `b` only when `a` is `null` or `undefined`. `a || b` uses `b` whenever `a` is
*falsy* — which includes `0`, `''`, `false`, and `NaN`. For "default only when missing",
`??` is the correct operator; `||` silently eats legitimate falsy data.
</details>

<details>
<summary>Hint 3 — where the `undefined` in `pluck` comes from</summary>

With `noUncheckedIndexedAccess` on, `obj[key]` for a `Record<string, T>` is typed
`T | undefined` because the key isn't guaranteed to exist. So `return obj[key]` already has
the right type — you don't add the `undefined`, and you shouldn't remove it with `!`.
</details>

## Run

- `pnpm vitest run packages/03-typescript/exercises/junior/05-strict-null`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/junior/05-strict-null`
