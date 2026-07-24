# Job 3a — Decision hand-backs

Each listed exercise received a `DECISION.md` (learner fills the lower half before
implementing) and a README "## Decision (record before you implement)" section replacing
the pre-made choice. Tests were loosened only where they over-pinned a choice between two
correct designs; where a test encodes a real correctness difference, it stays as the
outcome-grader and `DECISION.md` carries the reasoning.

## 04-node-express

- **mid/03-query-and-pagination** — coerce-vs-400. Four edge tests hard-pinned the coerce
  branch; loosened via `expectClampedOr400` to accept either a 200-clamped or 400-issues
  response. Reference (coerce) green (16/16).
- **senior/03-rest-crud** — cursor-vs-offset + deleted-cursor policy. Suite is
  cursor-specific (nextCursor, stale-cursor→400); NOT loosened (would need a suite
  rewrite). DECISION.md carries model choice + the bare-id-vs-composite-cursor
  deleted-anchor reasoning; tests grade the cursor outcome.
- **senior/04-rate-limiter** — sliding-vs-counter. Sliding-proof test encodes the real
  boundary-burst correctness difference; NOT loosened. DECISION.md asks the learner to
  choose and, if counter, document the accuracy traded away.

## 05-mongodb

- **mid/04-basic-relationships** — embed-vs-reference AND drop-vs-preserve orphans. NOT
  loosened. Embed vs reference is invisible to the exported contract
  (`{ orderId, amount, customerName }[]` is identical either way, and the fixture fixes a
  reference layout), so no test can observe it — pure `DECISION.md` reasoning. Drop vs
  preserve is a real correctness difference: the suite pins inner-join (orphan `#4` dropped,
  both functions agree exactly), so it stays as the outcome-grader and `DECISION.md`
  defends drop + when to preserve. README's pre-defined "Missing-customer behavior"
  replaced with the Decision section. Reference green.
- **senior/01-repository** — collation-vs-shadow-field for case-insensitive email
  uniqueness. NOT loosened (none needed): no test pins the mechanism — the suite grades the
  outcome (case-insensitive `findByEmail`, dup-by-casing → `DuplicateEmailError`,
  case-insensitive bulk upsert), which a shadow-field impl passes identically. `DECISION.md`
  made **required**; README gained a Decision section. Reference (collation) green (16/16).
- **senior/03-indexes-and-explain** — the clean hand-back. README printed the answer index
  `{ userId: 1, type: 1, createdAt: -1 }` verbatim (ESR paragraph) plus an
  `IXSCAN on { userId, type, createdAt }` in the Example comment. **Both deletions done**:
  ESR paragraph genericized to name the principle without the worked answer, Example comment
  now reads "IXSCAN on your compound index". Replaced with a `DECISION.md` prompt to design
  the index and justify key order field-by-field (ESR) + the covered-count second index.
  Tests NOT loosened — the existing `explain()` plan assertions (IXSCAN, no `SORT`,
  `totalDocsExamined ≤ limit*2`, covered `COUNT_SCAN` with 0 docs) already grade whether the
  designed index works; verified green with the reference index (9/9).

Verification: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb` → 10 files, 115
tests passed, no type errors. Changes are markdown-only (READMEs + new DECISION.md files);
no test or `src`/`solution` code touched.

## 01-js-core + 02-js-async

- **01/senior/04-deep-equal** — greedy-vs-backtracking Set/Map matching. DECISION.md asks
  whether the learner's matching strategy is sound and what input breaks a naive greedy
  match; suite pins deep-equal correctness (not loosened — DECISION.md is the reasoning).
- **02/mid/11-debounce-basic + 02/mid/12-throttle-basic** — the canonical "which tool and
  why" pair. A DECISION.md on each frames debounce (settle) vs throttle (rate); no test
  loosening (each exercise tests its own primitive).
- **02/senior/03-async-pool** — fail-fast vs collect-all. The exercise already ships BOTH
  as separate exports with different return shapes, so no loosening; DECISION.md records
  which contract a call site reaches for and why the shapes can't collapse.

DECISION.md + README-section only across all four; no test or solution code touched.
Solutions green (89 tests).

## 06-react + 07-capstones

- **06/senior/03-compound-components** — automatic vs manual tab activation (both valid
  WAI-ARIA). LOOSENED: the activation test now branches on the learner's `aria-selected`
  behavior (auto → panel changes on arrow; manual → focus only, Enter/Space activates);
  the two arrow-wrap tests dropped their secondary `aria-selected` assertion (their
  subject is focus wrapping). Auto reference green.
- **06/mid/07-derived-state** — inline vs useMemo. Not loosened (correctness is identical;
  tests grade behavior). DECISION.md catches the "reach for useMemo without a reason"
  instinct; the mirror-into-state anti-pattern stays banned.
- **06/senior/04-render-performance** — what to memoize / cost of memoizing everything.
  Not loosened (onRowRender budgets are the outcome-grader). DECISION.md requires listing
  each memoization with render-count evidence + what was left plain.
- **07/senior/01-job-queue** — does backoff hold a concurrency slot? Genuinely open (the
  suite's concurrency + backoff tests don't observe it together). Not loosened; DECISION.md
  asks the learner to decide, defend, and add their own slot-behavior test.

Solutions green (58 tests). Only the compound-components test was loosened.
