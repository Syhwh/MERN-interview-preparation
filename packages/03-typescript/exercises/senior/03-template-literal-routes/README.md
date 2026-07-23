# 03 — Template-Literal Routes

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: template literal types, recursive conditional types, `infer`, URL encoding, exactOptionalPropertyTypes

## Statement

Your router registers paths as plain strings — `'/users/:id/posts/:postId'` — and every
call site builds URLs by hand with string concatenation. Typos in param names ship to
production because nothing connects the pattern to the params object. Template literal
types can close that gap: the compiler can *parse the pattern* and derive the exact
params type, so a missing or misspelled param is a compile error, not a 404.

Implement the type-level parser and the two runtime companions:

```ts
type ExtractParams<Path extends string>
// '/users/:id/posts/:postId' → { id: string; postId: string }
// '/users/:id/:tab?'         → { id: string; tab?: string }
// '/health'                  → {}

function buildPath<P extends string>(pattern: P, params: ExtractParams<P>): string

function matchPath<P extends string>(pattern: P, actual: string): ExtractParams<P> | null
```

## Requirements

1. **`ExtractParams<Path>`** parses `/`-separated segments: a segment `:name`
   contributes `{ name: string }`; a segment `:name?` contributes an **optional**
   property `{ name?: string }`; every other segment contributes nothing. It must
   support params in any position (leading, trailing, adjacent — `'/f/:a/:b'`) and
   collapse to a single flat object type. A pattern with no params yields the empty
   object type `{}` (deliberate: any params object is acceptable then, and the empty
   literal `{}` is assignable — `Record<never, never>` would behave the same; we pick
   `{}` and say so).
2. Under `exactOptionalPropertyTypes`, an optional param is `tab?: string` — callers
   either pass a string or **omit the key**; explicitly passing `undefined` is a
   compile error.
3. **`buildPath`** substitutes each `:name` segment with `encodeURIComponent(value)`.
   Optional-param segments are **dropped entirely** (no empty segment, no dangling
   slash) when the param is absent. If a *required* param is missing at runtime
   (types bypassed via `as`), it throws an `Error` naming the param and the pattern —
   belt and braces.
4. **`matchPath`** parses `actual` against the pattern and returns the typed params
   (values decoded via `decodeURIComponent`) or `null` on any mismatch: wrong static
   segment, wrong segment count, or an empty segment where a required param belongs.
   Optional params may be absent in `actual`; when consecutive optional params are
   ambiguous, matching is **greedy left-to-right** (`'/a/:x?/:y?'` vs `'/a/b'` binds
   `x`, not `y`).
5. Both functions preserve leading/trailing slashes of the pattern.

## Edge cases you must handle

- Pattern with no params (`'/health'`, `'/'`)
- Adjacent params (`'/files/:dir/:name'`) and a trailing static segment after a param
- Optional param at the end and in the middle (`'/a/:x?/b'` matches both `'/a/b'` and `'/a/c/b'`)
- Values needing encoding round-trip: `'a b/c'` → `'a%20b%2Fc'` → `'a b/c'`
- `buildPath` with a missing required param (types defeated) → descriptive throw
- `matchPath`: too many / too few segments → `null`
- `matchPath`: empty segment for a required param (`'/users/'` vs `'/users/:id'`) → `null`
- `matchPath`: malformed percent-encoding in a param position (`'%ZZ'`) → `null`, not a throw
- Trailing slash in the pattern is preserved by `buildPath`

## Constraints

- No external libraries, no regexes derived at the type level — recursive template
  literal conditional types only.
- No `any`; casts only where a generic conditional type is provably unresolvable while
  `P` is generic (comment them).
- `matchPath` must not throw on hostile input — return `null`.

## Example

```ts
buildPath('/users/:id/posts/:postId', { id: '42', postId: '7' })
// '/users/42/posts/7'

buildPath('/users/:id/:tab?', { id: '42' })          // '/users/42'
buildPath('/search/:q', { q: 'a b/c' })              // '/search/a%20b%2Fc'
buildPath('/users/:id', {})                          // ✗ compile error: id missing

matchPath('/users/:id/:tab?', '/users/42/posts')     // { id: '42', tab: 'posts' }
matchPath('/users/:id', '/teams/42')                 // null
```

## What a senior answer looks like

- Splits recursively on the *first* `/` (`` `${infer Head}/${infer Rest}` ``) and lets
  a per-segment helper classify `:name?` before `:name` — ordering the conditionals is
  the whole trick
- Flattens the accumulated intersection with a homomorphic `Simplify` map so hovers
  and errors show `{ id: string; tab?: string }`, not a five-way intersection
- Chooses `{}` vs `Record<never, never>` for the no-params case *on purpose* and can
  articulate the difference (there is none for assignability here — it's about intent)
- Runtime matching handles optional segments by trying consume-then-skip (bounded
  backtracking) instead of ad-hoc length arithmetic that breaks for middle optionals
- Encodes on build and decodes on match — and knows `decodeURIComponent` throws on
  malformed input, so wraps it and converts to a `null` match
- Keeps the runtime dumb and the types smart: one commented cast where
  `ExtractParams<P>` is unresolvable for generic `P`

## Run

- `pnpm vitest run packages/03-typescript/exercises/senior/03-template-literal-routes` — runs
  the runtime tests (`test/template-literal-routes.test.ts`) and the type-level tests
  (`test/template-literal-routes.test-d.ts`); both import your code via the
  `#ex/03-template-literal-routes` alias.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/senior/03-template-literal-routes`
  verifies the reference (the alias flips to `solution/`).
