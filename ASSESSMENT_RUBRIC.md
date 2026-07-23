# Assessment Rubric

Grading rubric for the assessment tier (`packages/<pkg>/<PREFIX>-assessments/`).
Separate from `RUBRIC.md`, which scores exercise submissions: exercises measure whether
you can *build to a known contract*; assessments measure whether the concept *transfers*
— applied in a shape you haven't seen, defended in writing, and correct against tests you
were never shown.

The bar is **tier-calibrated** (same rule as the exercise evaluator): an assessment's
`Difficulty:` tag sets the standard the verdict is measured against. Engineering facts
are named at every tier; only the bar moves.

## Dimensions and weights

Weights vary slightly per assessment (each `ASSESSMENT.md` may override); these are the
defaults, modeled on `JSCORE-assessments/mid/09-10-functional-recursion`:

| Dimension | Weight | 5 looks like | 1 looks like |
|---|---|---|---|
| **Transfer** | 25% | The principle shows up correctly in the unfamiliar arrangement — the learner recognized *which* tool applies and *why*, without the exercise's original framing | Pattern-matched the nearest memorized kata; solution shape fights the actual problem |
| **Correctness under held-out tests** | 25% | Visible AND held-out suites green; behavior correct in categories the learner was only told about, not shown | Visible green, held-out red in the announced categories — coded to the visible tests |
| **Design judgment** | 20% | `DECISION.md` (where required) states ≥2 viable options, what each optimizes for, a choice driven by a named constraint, and what would change their mind; implementation matches the recorded choice | No real alternatives considered, or the implementation contradicts the recorded decision |
| **Diagnosis** (review/debug/repair formats) | 15% | Finds the seeded design/operational flaw no test catches; explains the failure mode, not just the fix | Finds only what the visible tests already point at |
| **Complexity & resource behavior** | 10% | Meets the house gates where present; can state the complexity class and what input shape breaks it | Quadratic-where-linear, leaked timers/listeners, unbounded growth under the gate inputs |
| **Communication** | 5% | Written explanation reads clean in one pass: assumptions stated, tradeoffs named, terms used correctly | Explanation restates the code line-by-line or asserts correctness without evidence |

For formats where a dimension does not apply (e.g. Diagnosis in a pure composite build),
redistribute its weight evenly across the remaining dimensions and say so in the report.

## Scoring

Score each applicable dimension 1–5 with concrete evidence (file/line, test name, or
quoted DECISION.md text). Weighted total out of 5.

| Weighted score | Verdict (tier-calibrated) | RUBRIC.md hire-signal equivalent |
|---|---|---|
| ≥ 4.5, no dimension < 4 | **Exceeds the <tier> standard** | tier above's "hire" territory — at senior tier: "strong senior, may have staff signal" |
| ≥ 3.5, no dimension < 3 | **Meets the <tier> standard** | "<tier> — hire" |
| ≥ 2.5, or one dimension = 2 | **Approaching the <tier> standard** | "no hire at <tier>; re-take after remediation" |
| < 2.5, or any dimension = 1 | **Below the <tier> standard** | "no hire at <tier>; return to the feeding exercises" |

## Hard rules

- **A defended choice the tests don't expect is a pass** if the defense holds and the
  implementation matches the choice. Divergence from the author's design is not a defect;
  divergence from *your own recorded decision* is.
- **Hint accounting caps Transfer**: each hint level used (per the evaluator's ladder)
  caps Transfer one point lower. Guided completion is learning, not transfer.
- **Held-out failures in an announced category cap Correctness at 2** — the categories
  were disclosed; coding to the visible suite is the exact anti-signal.
- **Modifying visible tests to pass = automatic Below standard** (same as RUBRIC.md).
- Re-takes are expected and unpenalized: rotate held-out probes, re-run, report the new
  score alongside the old one.

## Verdict output

The assessment evaluator reports: per-dimension score + evidence, weighted total, the
tier-calibrated verdict, hint accounting, and one "next assessment or remediation"
recommendation. Never a career-level hiring judgment.
