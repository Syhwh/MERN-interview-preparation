# 08 — Typed Config

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: parsing at boundaries, coercion, defaults, throwing on invalid input, typed return shapes

## Statement

Config arrives as strings — environment variables, `.env` files, query params — but the
rest of your app wants typed values. Write the boundary function that turns a raw string
bag into a validated `AppConfig`, coercing each field to its real type, defaulting the
missing ones, and refusing (loudly) anything it can't coerce.

```ts
interface AppConfig {
  port: number
  debug: boolean
  name: string
}

function parseConfig(raw: Record<string, string | undefined>): AppConfig
```

## Requirements

1. **`PORT`** → `port: number`. Parse to an integer; valid range is `1`–`65535`. Missing
   → default `3000`. Anything non-integer, out of range, or ≤ 0 → **throw**.
2. **`DEBUG`** → `debug: boolean`. `"true"` → `true`, `"false"` → `false`, missing →
   `false`. Any other string → **throw**.
3. **`NAME`** → `name: string`. Missing → default `"app"`.
4. The return value is a fully-typed `AppConfig` — `port` is a `number`, not a `string`.

## Edge cases you must handle

- `parseConfig({})` → `{ port: 3000, debug: false, name: 'app' }` (all defaults)
- `PORT: 'abc'`, `'0'`, `'-1'`, `'70000'`, `'80.5'` → throw
- `DEBUG: 'yes'` (or any non-boolean string) → throw

## Constraints

- No external libraries. Strict TS must pass.
- Coerce and validate at this boundary; never return a field still typed (or valued) as
  a raw string.
- Throw on invalid input — do not silently fall back to a default for a value that was
  present but wrong.

## Example

```ts
parseConfig({ PORT: '8080', DEBUG: 'true', NAME: 'api' })
// { port: 8080, debug: true, name: 'api' }

parseConfig({}) // { port: 3000, debug: false, name: 'app' }
parseConfig({ PORT: 'nope' }) // throws
```

## What a strong answer looks like

- Separates "missing → default" from "present but invalid → throw"; a wrong value is a
  bug to surface, not a reason to silently use the default
- Gives each field a small dedicated coercer that owns its default and validation, so
  `parseConfig` reads as a flat assembly rather than a nested pile of `if`s
- Validates `PORT` as an integer in range (`Number.isInteger` + bounds), not just
  `Number(x)` truthiness — `'80.5'` and `'70000'` are both rejected
- Returns a value whose type is exactly `AppConfig`, so downstream code never re-checks
  or re-coerces

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/08-typed-config`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/08-typed-config`
