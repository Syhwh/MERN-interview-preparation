# Spoiler Strip — packages/06-react (Job 1)

Scope: all 15 exercise READMEs (mid/ 01–10, senior/ 01–05). A previous pass removed
every "What a senior/strong answer looks like" section (verified gone in all 15) and
did most targeted prunes; this pass audited every file against the tests, completed
two remaining prunes, and recorded the mandated keeps. No `src/`, `test/`,
`solution/`, or `SOLUTION.md` files were touched.

Arbiter applied throughout: delete only where a test becomes *undiscovered*; keep
(and flag) where the README line is the only enforcement of a contract.

## Totals (git diff --stat, uncommitted, previous pass + this pass combined)

`15 files changed, 42 insertions(+), 280 deletions(-)` → **net −238 lines**.

## Per-file

### mid/01-controlled-forms — verified + flagged keep
- Deleted (prev pass): strong-answer section (13 lines); technique phrasing in
  Statement ("mirrors validation into state") and Constraints ("State holds only the
  values and which fields have been touched").
- **FLAGGED KEEP**: Constraints line "Do not mirror `errors` into state; compute them
  from the current values." No test enforces derive-don't-store (all 8 tests are
  behavioral); this README line is the only enforcement. Kept per special rule.

### mid/02-fetch-effect — verified, no further changes
- Deleted (prev pass): strong-answer section (14 lines); the "per-run active flag
  flipped in cleanup" recipe from Requirement 4 and Constraints (technique naming;
  the tested contract — stale settlements ignored, no post-unmount updates — stays).

### mid/03-list-crud — completed this pass + flagged keep
- Deleted (prev pass): strong-answer section (15 lines); `map`/`filter`/spread recipe
  from Constraints.
- Deleted (this pass): "(the index-key trap)" parenthetical in the edge list —
  technique/cause naming; the tested behavior ("done state intact after delete",
  test line 134) remains fully described, and id-keys are already mandated in
  Requirements (kept section).
- **FLAGGED KEEP (light)**: Constraints "Derive the visible list from `todos` +
  `filter` on render" — no test enforces it; kept (Constraints are a keep section).

### mid/04-custom-hooks-basics — verified + flagged keep
- Deleted (prev pass): strong-answer section (16 lines); `useCallback` and
  "lazy `useState` initializer" technique naming in Constraints (rewritten to the
  observable contract: stable identity; no write-back on mount).
- **FLAGGED KEEP**: "Lazy init: reads from storage on first render only"
  (Requirement 3) and "must not write back to storage on mount" (Constraints). No
  test asserts read-once or no-write-on-mount; README is the only enforcement.

### mid/05-context-basics — verified + flagged keep (primary flag)
- Deleted (prev pass): strong-answer section (15 lines); the full recipe
  ("null default + guard", "useMemo(...)/useCallback" wiring) from Statement,
  Requirement 3, and Constraints.
- **FLAGGED KEEP**: Requirement 2 "context value object is memoized so its identity
  changes only when `theme` changes" and Constraints "Do not hand a fresh value
  object to the provider on every render." The current test file has NO identity or
  render-count assertion — these lines are the only enforcement. A parallel job is
  adding render probes to mid/05 (and mid/03) tests; lines kept regardless, per
  instruction.

### mid/06-use-reducer-basics — verified, no further changes
- Deleted (prev pass): strong-answer section (13 lines). Edge-list pin "return the
  same state reference" kept — it is a testable contract (`toBe` semantics).

### mid/07-derived-state — EXCEPTION file, verified
- Deleted (prev pass): strong-answer section only (12 lines).
- Kept per exception: the memo-or-not / anti-pattern tradeoff discussion in the
  Statement and Constraints stays for the later "learner decision" job. The
  `onRenderDerivation` recompute contract is test-enforced and stays.

### mid/08-conditional-lists — verified, no further changes
- Deleted (prev pass): strong-answer section (12 lines); "key by `item.id`, never
  index/query-derived" technique naming in Requirement 7, edge list, and
  Constraints. The tested contract (survivor rows not remounted, proven via
  `onItemMount`) remains fully described — test stays discoverable.

### mid/09-portal-and-modal — verified, no further changes
- Deleted (prev pass): strong-answer section (13 lines);
  "`event.target === event.currentTarget`" recipe in Constraints. Kept contract
  pins: dialog ARIA, Escape/backdrop dismissal, focus in/restore, no leaked
  listeners — all test-enforced.

### mid/10-component-composition — verified, no further changes
- Deleted (prev pass): strong-answer section only (15 lines).

### senior/01-race-safe-hooks — verified, no further changes
- Deleted (prev pass): senior-answer section (14 lines); "closure/AbortController is
  your friend" hint in Constraints. Kept contract pins: abort on deps change /
  reload / unmount, stale settlement ignored, timer cleanup — all test-enforced.

### senior/02-actions-optimistic — verified, no further changes
- Deleted (prev pass): senior-answer section (17 lines); the `useFormStatus`
  child-component gotcha walkthrough in Requirement 5 (the tested contract —
  button disabled while pending, via `useFormStatus` — stays); "bug-prone pattern"
  aside in Constraints.

### senior/03-compound-components — EXCEPTION file, verified
- Deleted (prev pass): senior-answer section only (15 lines).
- Kept per exception: "Design choice to document: automatic vs manual activation"
  section intact for the later job. ARIA/keyboard contract pins all kept
  (test-enforced, labeled "tested exactly").

### senior/04-render-performance — completed this pass; EXCEPTION file
- Deleted (prev pass): senior-answer section (14 lines).
- Deleted (this pass): the "five sins" answer key (5 numbered items naming the exact
  fixes: memoize `Row`, stable handler/style, `useMemo` the filter, id keys,
  memoized context value). Replaced with a 3-line hint-free section stating there
  are five distinct causes to diagnose. Rationale: the perf tests stay fully
  discovered via the kept "Render-count budget" section and the `onRowRender`
  instrumentation contract; the sins list was solution-path disclosure, exactly the
  rule-2 technique naming (item 5 was verbatim "context value recreated every
  render"). The exception's memo-or-not tradeoff prose was not affected — no such
  discussion exists outside the (already removed) senior-answer section.
- Kept: format warning, instrumentation contract, Requirements, render-count
  budgets, Constraints.

### senior/05-use-suspense — verified, no further changes
- Deleted (prev pass): senior-answer section (17 lines); the "invalidate() then
  retry()" ordering recipe in Requirement 4 (rewritten to the tested outcome:
  "retry must trigger a genuine refetch"); "closure cache" naming in Constraints;
  the console.error-filtering "Testing note" (test hygiene advice, not contract).

## Flagged keeps (summary for the arbiter / parallel test job)

1. mid/05-context-basics — memoized context value (Req 2 + Constraints): README-only
   enforcement until the parallel render-probe job lands.
2. mid/01-controlled-forms — derive-don't-store errors (Constraints): README-only.
3. mid/04-custom-hooks-basics — lazy init / no write-back on mount (Req 3 +
   Constraints): README-only.
4. mid/03-list-crud — derived visible list (Constraints): README-only; parallel job
   is adding probes to mid/03 tests.
