# 05 — Parse, Don't Validate

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: unknown at trust boundaries, discriminated unions, conditional & mapped types, type inference from values

## Statement

Every payload that crosses into your service — request bodies, queue messages, rows
from a loosely-typed driver — arrives as `unknown`. The "parse, don't validate" idea:
instead of a boolean check that leaves the type as `unknown`, a parser *produces* a
typed value (or a precise list of everything wrong with the input). You are building
the miniature zod your team will actually use, so the type-level story matters as
much as the runtime one.

Implement a set of schema combinators. Every schema exposes a single method:

```ts
interface Schema<T> {
  parse(input: unknown): Result<T>
}

type Result<T> = { ok: true; value: T } | { ok: false; issues: Issue[] }
type Issue = { path: (string | number)[]; message: string }
```

Combinators to export: `str()`, `num()`, `bool()`, `literal(value)`,
`optional(schema)`, `nullable(schema)`, `object(shape)`, `array(schema)`,
`union(...schemas)` — plus the type-level centerpiece, `Infer<S>`, which extracts
the parsed TypeScript type from any schema value.

## Requirements

1. `str()`, `num()`, `bool()` parse exactly their primitive. `num()` **rejects
   `NaN`**. Wrong input → `{ ok: false, issues: [{ path: [], message }] }` with a
   human-readable, non-empty message.
2. `literal(v)` accepts exactly `v` (compared with `===`) and its schema type is the
   literal type: `literal('admin')` is a `Schema<'admin'>`.
3. `optional(schema)` returns an `OptionalSchema<T>` (a `Schema<T | undefined>`
   carrying an `optional: true` marker): `undefined` parses to `undefined`;
   anything else delegates to the inner schema.
4. `nullable(schema)` is a `Schema<T | null>`: `null` parses to `null`, everything
   else delegates.
5. `object(shape)` (shape = record of schemas):
   - non-object input (including `null` and arrays) → single root issue;
   - **unknown keys are stripped** from the output;
   - a **missing required key** is reported at `path: [key]` — `optional(...)`
     properties may be absent (and stay absent in the output: no `key: undefined`
     is written for an absent or explicitly-`undefined` optional property);
   - every failing property is reported, each issue's `path` prefixed with its key.
6. `array(schema)` parses every element, prefixing each issue's path with the
   element index.
7. `union(...schemas)` (at least one variant) returns the **first** successful
   parse; if all fail, it reports the **concatenated issues of every variant**.
8. **All issues are collected — never fail-fast.** A payload with five problems
   yields five issues in one `Result`, with precise paths into nested structures
   (e.g. `['users', 2, 'email']`).
9. **`parse` never throws.** The only failure channel is `{ ok: false }`.
10. `Infer<S>` extracts the parsed type: `Infer<Schema<T>>` is `T`, and for
    `object(...)` schemas the computed type must be *exact* — `optional(x)`
    properties become **optional properties** (`key?: T`, per
    `exactOptionalPropertyTypes` semantics), not `key: T | undefined`.

## Edge cases you must handle

- `num()` given `NaN` → failure (it is a `number` to `typeof`, but never valid data)
- `object` given `null` or an array → one root-path issue, not a crash
- Missing key vs. key explicitly set to `undefined` — both fine for `optional` (and neither writes the key into the output); for a required key, missing → `required` at `[key]`, explicit `undefined` fails the inner parse at `[key]`
- Multiple simultaneous failures across sibling and nested properties → all reported
- Deep nesting: issue paths compose across `object` → `array` → `object`
- Unknown keys in the input never appear in the parsed value
- `union` where every variant fails → issues from all variants, in variant order
- The empty object schema `object({})` accepts `{ extra: 1 }` and returns `{}`

## Constraints

- No external libraries; no exceptions as control flow (`parse` must never throw).
- Strict TS: no `any`, no `@ts-ignore`, no non-null assertions. The tsconfig has
  `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` on.
- `Infer` must be a pure type-level computation — no helper values, no casts in
  test code required to use it.
- Keep issue `path` arrays fresh per issue (no shared mutable path array).

## Example

```ts
const userSchema = object({
  id: str(),
  age: optional(num()),
  tags: array(str()),
})

type User = Infer<typeof userSchema>
// → { id: string; age?: number; tags: string[] }

userSchema.parse({ id: 'u1', tags: ['a', 1], junk: true })
// → { ok: false, issues: [{ path: ['tags', 1], message: '…' }] }

userSchema.parse({ id: 'u1', tags: [] })
// → { ok: true, value: { id: 'u1', tags: [] } }   (junk stripped, age absent)
```

## What a senior answer looks like

- `Result<T>` used as a real discriminated union — narrowing on `ok`, never casting
- `Infer` falls out of the design: schemas carry `T` structurally, so
  `S extends Schema<infer T> ? T : never` does the work — the cleverness lives in
  `object`'s return type (key remapping to split required/optional keys), not in `Infer`
- Optional properties produced with a real `?` modifier and `Exclude<…, undefined>`
  on the value side — demonstrates understanding of `exactOptionalPropertyTypes`
- Issue paths built by *prefixing at each layer* (`[key, ...issue.path]`) — no
  global mutable path state threaded through
- Combinators compose: `object`/`array`/`union` recurse through `schema.parse`
  and only translate paths, so each combinator stays single-responsibility
- Runtime `optional` detection via the marker property, mirroring the type-level
  marker — one source of truth for both worlds

## Run

- `pnpm vitest run packages/03-typescript/exercises/senior/05-parse-dont-validate` — your
  implementation (`test/parse-dont-validate.test.ts` runs the runtime suite;
  `test/parse-dont-validate.test-d.ts` typechecks `Infer` and friends).
- Tests import from `#ex/05-parse-dont-validate` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/senior/05-parse-dont-validate`
  verifies the reference.
