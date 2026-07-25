# TS Placement — where to start in the TypeScript track

**Difficulty**: Placement · **Time box**: 45 min · **Topics**: reading tsc errors, strict-null boundaries, typing existing JS without `any`, narrowing unions

## Statement

Closed-book placement before the TS mid tier. Three independent **capability
threads**, each its own `describe` block in the tests, each graded on its own —
there is no single pass/fail. Implement every export in `src/index.ts` (bodies
currently throw `Not implemented`). The signatures in the stub are the contract:
do not widen them, and do not reach for `any`, `as`, `!`, or `@ts-ignore` —
the tests contain type-level assertions that fail the package typecheck the
moment a type is laundered.

### Thread 1 — read-and-fix-a-compiler-error

`src/broken.ts.txt` holds three small functions, each hiding one classic
compile error. The skill probed is *reading the compiler*, so the workflow is:

1. `cp src/broken.ts.txt src/broken.ts` (from this directory).
2. `pnpm --filter @interview/03-typescript typecheck` — read the three errors.
3. Implement corrected versions in `src/index.ts`:
   - `fixedGetLength(s: string | null | undefined): number` — the string's
     length, `0` for `null`/`undefined`.
   - `fixedApplyDiscount(price: number, percent: number): number` — `price`
     reduced by `percent` percent. `percent` must be a finite number in
     `[0, 100]`; anything else (including `NaN` and `Infinity`) throws a
     `RangeError`.
   - `fixedLabel(status: Status): string` — `'draft' → 'Draft (not visible)'`,
     `'published' → 'Published (live)'`, `'archived' → 'Archived (read-only)'`.
     Every union member must return.
4. **Delete `src/broken.ts`** before your final run — the package must
   typecheck clean again.

### Thread 2 — annotate-existing-js

The runtime behavior exists today as untyped JS:

```js
function pluck(items, key) {
  return items.map((item) => item[key])
}

function getOrDefault(record, key, fallback) {
  const value = record[key]
  return value === undefined ? fallback : value
}
```

The stub declares the strict typed contract these should satisfy (`pluck` is
generic over the item type and key; `getOrDefault` over the value type).
Implement the bodies so they compile under those signatures with strict mode
and `noUncheckedIndexedAccess` on. If you find yourself wanting `any` or a
cast, the types are telling you the implementation is wrong.

### Thread 3 — narrow-a-union

- `formatInput(x: string | number | null): string` — strings come back
  trimmed, numbers fixed to two decimals (`3.14159 → '3.14'`), `null` becomes
  `'(empty)'`.
- `describeShape(shape: Shape): string` — `Shape` is a two-variant
  discriminated union. `{ kind: 'circle', radius: 2 } → 'circle r=2 area=12.57'`
  (area = π·r²), `{ kind: 'rect', width: 3, height: 4 } → 'rect 3x4 area=12.00'`
  (area = w·h), areas always to two decimals.

Narrow with `typeof` and the `kind` discriminant. No casts.

## Rules (closed book)

- One sitting, 45 minutes. Note your actual time.
- No docs, no web search, no AI assistance, no peeking at exercise solutions
  elsewhere in the repo.
- The compiler is **allowed and expected** — its error messages are part of
  the assessment, especially in thread 1. Editor autocomplete is fine.
- No new dependencies; do not edit the tests.

## Definition of green

A thread counts as green only when **both** hold:

1. its visible tests pass: `pnpm vitest run packages/03-typescript/TS-assessments/placement`
2. the package typechecks: `pnpm --filter @interview/03-typescript typecheck`

The type-level assertions (`expectTypeOf`, `@ts-expect-error`) only bite under
tsc, so a green vitest run alone proves nothing about your types.

## Verdicts — per thread, never overall

Each thread on its own — no single pass/fail.

- **Confident** (green in one or two tries, within the time box, no laundered type) →
  start TS **mid at exercise 01**.
- **Shaky** (needed the tests to tell you what `tsc` already said, ran over, or reached for
  `any`/`as`/`!`) → do the **junior** exercises for that thread first, then **re-take**:

  | Shaky thread | Do these first |
  |---|---|
  | 1 · read-and-fix-a-compiler-error | `exercises/junior/05-strict-null`, then `02-primitives-and-inference` |
  | 2 · annotate-existing-js | `exercises/junior/01-annotate-js`, then `06-function-and-array-types` |
  | 3 · narrow-a-union | `exercises/junior/04-typeof-narrowing`, then `03-interfaces-vs-aliases` |

  (Each junior exercise names its own mid successor, so once it's green you know where to
  rejoin.) Shaky on two or more threads → work the junior TS set end-to-end, then re-place.

## Held-out suite

A second, evaluator-owned suite exists at `test/held-out.test.ts` and does not
run by default. It probes the same three threads with harder variants in these
**categories**: strict-null boundary handling, `any`-laundering detection, and
narrowing completeness. Do not read it before your attempt — its findings are
part of your verdict.

## Run

- Attempt: `pnpm vitest run packages/03-typescript/TS-assessments/placement`
- Typecheck (required for green): `pnpm --filter @interview/03-typescript typecheck`
- Evaluator only: `pnpm test:held-out` (or `HELD_OUT=1 pnpm vitest run packages/03-typescript/TS-assessments/placement/test/held-out.test.ts`)

## Re-placement

If you re-place after remediation, treat it as a fresh closed-book sitting:
reset `src/index.ts` to the stub, wait at least a few days, and have the
evaluator rotate the held-out variants (see ASSESSMENT.md) so the second
attempt measures transfer, not recall.
