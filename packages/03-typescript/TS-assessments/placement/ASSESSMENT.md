# TS Placement — evaluator notes

Closed-book, 45 min, three capability threads. Verdicts are **per thread**;
never collapse them into one pass/fail. "Green" for any thread means visible
tests pass **and** `pnpm --filter @interview/03-typescript typecheck` is clean
— the type-level assertions only fire under tsc.

## What each thread probes

### 1 · read-and-fix-a-compiler-error

Whether the learner treats tsc as a collaborator or an obstacle. The three
planted errors are the strict-mode canon: a possibly-`undefined` access
(TS18048), arithmetic on a wrongly-typed parameter (TS2362/2363), and a
missing return path under a declared return type (TS2366). A ready-for-mid
learner reads the error, names the underlying rule, and fixes the *type*, not
the symptom.

Misconceptions per failing test:

- *"returns 0 at the null/undefined boundary"* fails → fixed the compile error
  with `!` or a cast instead of an actual runtime branch; the undefined case
  still explodes or returns `NaN`.
- *"throws a RangeError … outside 0..100"* fails → changed `percent` to
  `number` but never asked what numbers are valid — type-level fix without the
  value-level contract.
- *"label for every status"* fails → silenced TS2366 by returning `''`/
  `undefined`-ish filler in a default branch rather than handling `'archived'`.
- Held-out NaN/Infinity variant fails while visible passes → wrote
  `percent < 0 || percent > 100` and forgot NaN compares false to everything;
  boundary thinking stops at the examples given.

### 2 · annotate-existing-js

Whether the learner can make given JS behavior compile under strict generic
signatures without laundering. Caveat to know as evaluator: because the stub
must typecheck (and the tests typecheck against it), the target signatures are
*visible in the stub* — so this thread measures implementing under those
types and resisting `any`, not inventing the signature blind. To probe
authorship verbally, ask the learner to explain **why** `pluck` needs
`K extends keyof T` and what `T[K]` buys over `unknown`.

Misconceptions per failing test:

- *"return type follows the key"* fails typecheck → signature was widened
  (`any`/`unknown[]` return); `expectTypeOf(...).toEqualTypeOf` rejects `any`
  by design.
- *"rejects keys that do not exist"* fails typecheck (unused
  `@ts-expect-error`) → parameters degraded to `any`/`string`, so the bad key
  compiled — this is the `any`-laundering detector.
- *"falsy ones … fallback when absent"* fails → used `record[key] || fallback`
  or truthiness instead of an `undefined` check; `0`/`''` get eaten.
- Compile error inside their `getOrDefault` body they can't get past →
  hasn't internalized `noUncheckedIndexedAccess` (`record[key]` is
  `T | undefined` and must be narrowed, not asserted).

### 3 · narrow-a-union

Whether narrowing is a working tool: `typeof` for primitives-plus-`null`, a
discriminant `switch` for a tagged pair, each branch typed as the concrete
member with no casts.

Misconceptions per failing test:

- *"reserves '(empty)' for null"* fails → checked `!x` instead of
  `x === null`, so `''` and `0` fall into the null branch.
- *"narrows a real union"* fails typecheck → signature widened (e.g.
  `x: any`), so `formatInput(undefined)` compiled and the `@ts-expect-error`
  went unused.
- *"each variant using that variant's own fields"* fails → narrowed by
  truthiness of fields (`'radius' in shape` misuse or casts) rather than by
  `kind`; usually accompanied by an `as` in their diff — check for it.
- Held-out degenerate-shapes variant fails → format string built ad hoc per
  test example instead of one rule (`toFixed(2)` on the area, raw field values
  elsewhere).

## Verdict → start point

| Threads confident | Start point |
| --- | --- |
| all three | TS mid, exercise 01 |
| shaky on 1 | pre-mid strict-mode/compiler-errors material, then mid 01 |
| shaky on 2 | pre-mid generics/`keyof` material, then mid 01 |
| shaky on 3 | pre-mid narrowing material (see `exercises/mid/02-type-narrowing` prerequisites), then mid 01 |
| shaky on ≥2 | full pre-mid TS pass, then re-place |

"Confident" = green (tests + typecheck) within the time box, no laundering in
the diff (`grep -nE '\bas\b|any|@ts-ignore|!\.'` over their `src/index.ts` is a
30-second audit). "Shaky" = ran over, needed repeated test-driven flailing at
things tsc had already said, or any laundering.

## Held-out rotation

When re-placing a learner who has seen a held-out run's output, rotate
surface details but keep the categories fixed:

- **strict-null boundaries**: swap whitespace-string/NaN/Infinity cases for
  other nullish-adjacent traps (`0`, `''`, `-0`, boundary percents like
  `100.0000001`).
- **any-laundering detection**: change the record/item shapes and key names;
  keep one `toEqualTypeOf` positive and one `@ts-expect-error` negative per
  function.
- **narrowing completeness**: new degenerate shape values and a different
  out-of-union argument in the `@ts-expect-error`.

Keep `describe` names identical to `visible.test.ts` — per-thread verdicts are
read off the describe-level results. Do not add threads or complexity gates;
harder *variants* only.
