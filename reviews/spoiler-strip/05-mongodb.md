# Spoiler strip — packages/05-mongodb (Job 1)

Scope: 9 exercise READMEs (mid/ 5, senior/ 4). 817 → 692 lines (−125 net; deletions partially offset by contract-preserving rewrites). No src/, test/, solution/, or SOLUTION.md touched.

## Per-file changes

### mid/01-basic-crud (82 → 72)
- Deleted "What a strong answer looks like" (single-mapper recipe, `ObjectId.isValid` guard, empty-`$set`-is-a-server-error tip, `deletedCount` technique).
- R4: removed the `findOneAndUpdate` + `returnDocument: 'after'` recipe; contract ("returns the updated `Item` / `null` / empty patch unchanged") kept verbatim.
- Kept: all edge cases (pure contract pins — invalid-id → `null`, double delete `true`/`false`, empty patch), the "one mapper" constraint (a stated design rule of the exercise, not a test trap), Topics line (CRUD method names are the exercise's surface, not a trick).

### mid/02-query-operators (79 → 66)
- Deleted "What a strong answer looks like" (`$in: []` already-matches-nothing tip, `escapeRegex` helper recipe, `$options: 'i'` recipe, skip-before-limit chaining tip).
- Requirements: stripped operator naming — `($gte/$lte)`, `($in)`, `($regex` with `i`)`, `($or)`. Behavioral contracts kept: inclusive bounds, at-least-one-tag, case-insensitive substring, literal-term semantics.
- R3 rephrased from "metacharacters must be **escaped**" (technique) to "characters like `.` or `(` must match themselves" (contract).
- Constraints: deleted "The search term must be escaped before it reaches `$regex`" — behavior fully pinned by edge cases (`'2.0'` not matching `2A0`; `'('` must not throw).
- Topics line de-spoilered: operator list → "query operators, filtering, sort/limit/skip, literal text search".
- Kept: "use MongoDB query operators — don't filter in JS" (genuine constraint), all edge cases.

### mid/03-simple-aggregation (78 → 64)
- Deleted "What a strong answer looks like" ($match-first ordering, one-`$group` triple accumulator, `$dateToString timezone: 'UTC'` recipe, final-`$project` rename recipe).
- R1: deleted the "Pipeline shape: `$match` → `$group` → `$sort`" recipe bullet; `$sum`/`$avg` naming → "sum of amount / average of amount".
- R2: removed "using `$dateToString`"; UTC month bucketing kept as contract.
- "must `$project` away the group `_id`" → "must emit exactly the documented keys — no `_id`" (shape contract without stage naming).
- Constraint rewritten: `$dateToString`-with-UTC recipe → "Month bucketing is UTC — environment-independent" (contract kept).
- Topics de-spoilered ($dateToString etc. removed). Kept: single-pipeline constraint, tie-break sort spec, all edge cases.

### mid/04-basic-relationships (79 → 66) — EXCEPTION
- Deleted ONLY "What a strong answer looks like". Everything else untouched per instructions: the `$lookup`/`$unwind`/`$project` requirement text, the defined inner-join orphan semantics, the Map-hash-join constraint, and the embed-vs-reference/tradeoff framing stay for the decision-conversion job.

### mid/05-indexes-basics (77 → 65)
- Deleted "What a strong answer looks like" (createIndex idempotency reliance, error-code-vs-message tip, executionStats-vs-queryPlanner tip, deep-search-the-plan recipe).
- Constraint trimmed: kept "must not assume a single fixed `winningPlan` shape — nesting varies across server versions" (contract pin, see ambiguous keeps), deleted the trailing "so walk the tree" (technique).
- Kept: E11000 / `err.code === 11000` semantics (contract pin per job spec), IXSCAN/COLLSCAN in R4 and Example (they define `planUsesIndex`'s meaning), index-not-precheck constraint (genuine).

### senior/01-repository (116 → 101) — EXCEPTION
- Deleted ONLY "What a senior answer looks like" (single `toUser` mapper, `isValid` guard, collation-vs-shadow-field verdict criteria, 11000-with-`cause` recipe, `$set`-from-present-fields, `_id` tie-break rationale).
- The collation-vs-shadow-field discussion in R3 stays per instructions (future learner-owned decision). All contract pins untouched.

### senior/02-aggregations (101 → 84)
- Deleted "What a senior answer looks like" — the biggest single removal in the package: the **double-`$group` shape** (re-group by order `_id` to recover per-order totals before regrouping), $match-first, `$lookup`-after-`$group`+`$limit` placement, tie-break sort spelled out as `$sort: { totalSpentCents: -1, _id: 1 }`.
- R1: deleted "`$unwind` + `$group` (`$multiply` inside a `$sum`)" and "`$dateToString`" recipes; replaced with the contract ("month key is UTC").
- R2: "`$lookup` into customers (+ `$unwind` + `$project`)" → "the name comes from the `customers` collection — the join happens inside the pipeline" (in-pipeline join is a genuine constraint given the one-`aggregate()` rule).
- R3: removed "(`$round`)"; "rounded to an integer" contract kept (86600/6 → 14433 edge case pins it).
- Constraint: removed "(`$multiply`/`$sum`, or `$map` + `$sum`)" recipe parenthetical.
- Topics: "$unwind/$group, $lookup" → "grouping, joins"; `$facet`/`$bucket` retained (see ambiguous keeps).
- Kept: exact output shapes, boundaries `[0, 5000, 20000, 100000]`, default bucket `'huge'`, all edge cases, one-pipeline/no-JS-math constraints.

### senior/03-indexes-and-explain (98 → 84) — EXCEPTION
- Deleted ONLY "What a senior answer looks like" (ESR recitation, covered-query `totalDocsExamined === 0` mechanics, recursive `inputStage` plan walking, descending-index `$first` technique, two-index budget).
- The Statement's ESR paragraph **printing the answer index `{ userId: 1, type: 1, createdAt: -1 }` verbatim is left in place** per instructions — the decision-conversion job removes it with the DECISION.md wiring. Ditto the "satisfiable with two indexes" constraint hint.

### senior/04-transactions (107 → 90)
- Deleted "What a senior answer looks like" (unique-`_id`-as-concurrency-gate reasoning, guarded-`$inc`-in-filter atomicity explanation, typed-error-propagation-aborts pattern, `withTransaction` retry ownership + safe-to-re-run reasoning, majority write concern, validate-before-session).
- Statement step 2: removed the **verbatim copy-pasteable `updateOne({ _id, balanceCents: { $gte } }, { $inc })` call** and `matchedCount === 0`; step 3: removed `$inc` naming. Behavioral text kept.
- Kept: "idempotency insert is the transaction's first write" (R2 — a stated requirement whose observable effect is tested), duplicate-`_id` error 11000 → `{ applied: false }` (contract pin per job spec), "guarded conditional update — no findOne then updateOne (that race is the whole point)" constraint (explicitly genuine), "let `withTransaction` handle retries — no hand-rolled loop" (genuine constraint), all edge cases.

## Ambiguous keeps (arbiter calls)
1. **senior/02 `$facet` / `$bucket` naming in R4 + Constraints + Topics.** By the letter of rule 2 ("use $facet here" = delete), these should go. Kept because the contract would become unguessable: the function is literally named `orderFacets`, the Constraints' allowed-JS clause ("picking the single `$facet` document out of it") depends on the term, and the `priceBuckets` row shape is defined by `$bucket`'s default output — with only boundaries and `'huge'` given, a learner couldn't derive the exact tested shape without knowing which stage produces it.
2. **mid/05 "winningPlan shape varies across server versions" constraint.** Half technique-adjacent, but without it `winningPlan.stage === 'IXSCAN'` reads as a valid solution and fails on FETCH→IXSCAN nesting for reasons invisible from the spec — contract would be unguessable. Trimmed only the "so walk the tree" instruction.
3. **senior/04 "guarded conditional update, predicate in the filter" (R3 + Constraints).** Names the technique, but the Constraints section frames it as the exercise's point ("that race is the whole point") and the job spec lists such phrasing under genuine constraints. Removed only the verbatim query code, not the rule.
4. **mid/01 & senior/01 "conversion lives in exactly one mapper" constraint.** A design rule the exercise imposes rather than a test trap; kept (likely untestable, but deleting it changes the assignment, not just the hints).
5. **senior/02 R1 "month key is UTC".** Added (not in the original prose — it was implicit in the deleted `$dateToString` recipe) so the bucketing boundary stays pinned after the recipe's removal.

## Not touched
`src/`, `test/`, `solution/`, `SOLUTION.md` in all nine exercises; both EXCEPTION files' statements/constraints beyond the senior-answer sections.
