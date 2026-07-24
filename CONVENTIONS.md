# Exercise Conventions

Every exercise in this repo follows the exact same anatomy. Tooling, the evaluator
agent, and the test-target switch all depend on it — do not deviate.

## Tiers

Exercises are split by difficulty tier under each package's `exercises/` directory:

- `exercises/junior/` — the pre-mid set (language semantics and first principles, for a
  learner a placement assessment routed below mid). Present in `01-js-core`,
  `02-js-async`, `03-typescript` only.
- `exercises/mid/` — the mid-senior set (usage-level, idiomatic, one rung below senior).
- `exercises/senior/` — the senior set (build-it-from-scratch, deep edge-case defense).

All tiers share the anatomy and tooling below. Each exercise README carries a
`Difficulty:` tag (`junior` / `Mid` / `Mid-Senior` / `Senior` / `Staff-adjacent`) that the
evaluator reads to calibrate its hire-signal bar.

### Junior tier — extra anatomy

Junior exercises target a learner whose gap is basic semantics, not abstraction. They keep
the five-part anatomy and add two things the mid tier does not:

- **A partial scaffold in `src/`.** Signatures and non-teaching plumbing are already
  written; only the teaching points are `// TODO`. A junior must not lose the exercise to
  setup. (In the dual-language packages, both `src/index.js` and `src/index.ts` carry the
  scaffold and the `// @unsolved` marker, exactly as mid does.)
- **Progressive hints in `<details>` blocks** in the README — a path forward that is *not*
  the solution. Collapsed by default so a learner chooses when to open them.

Every junior README **names its mid successor explicitly** (`**Feeds**: mid/<nn>-<slug>`);
if no successor exists, that is a finding, not an omission. Junior READMEs are the most
prescriptive in the repo: exact signatures, explicit restrictions, worked input→output
examples, and a short "what NOT to do" — a junior should never have to guess what is asked.

## Dual-language exercises (packages 01-js-core & 02-js-async only)

## Dual-language exercises (packages 01-js-core & 02-js-async only)

Exercises in the two plain-JS packages ship **two stubs** so a student can solve in
either language:

- `src/index.js` — JavaScript (JSDoc types)
- `src/index.ts` — TypeScript (real types)

Each stub's **first line** is a marker:

```
// @unsolved — delete this line to solve this exercise in <JavaScript|TypeScript>
```

The student deletes the marker from the file they choose and leaves it in the other.
The `tooling/language-pick.mjs` Vite plugin (wired into these two packages' vitest
configs) intercepts the test's `import '../src/index.js'` and loads whichever file is
"claimed":

- only `.ts` unmarked → runs `index.ts`; only `.js` unmarked → runs `index.js`
- both unmarked → runs `index.ts` (with a warning); neither unmarked → runs `index.js`
  so the tests fail with `Not implemented` (the correct unsolved state)

Because only the chosen file is imported, an untouched stub in the other language never
runs and cannot fail the suite. A **TypeScript** solution is additionally type-checked
by `pnpm --filter @interview/<pkg> typecheck` (strict); a **JavaScript** solution is
behaviour-checked only. `TEST_TARGET=solution` is unaffected — it always verifies the
JS reference in `solution/`. The other five packages are TypeScript-only (single
`src/index.ts` stub) and do not use this mechanism.

## Folder anatomy

```
packages/<package>/exercises/<tier>/<nn>-<slug>/
├── README.md          # The exercise statement (template below)
├── src/
│   └── index.js|ts    # Candidate stub — signatures + JSDoc/types, throws 'Not implemented'
├── test/
│   └── <slug>.test.js|ts    # Vitest tests: normal cases + edge cases
└── solution/
    ├── index.js|ts    # Senior-level reference implementation (mirrors src/ layout exactly)
    └── SOLUTION.md    # Approach, tradeoffs, complexity, senior talking points
```

Rules:

- **Tests import from `../src/index.js`** (always the `.js` extension, even in TS
  packages — the bundler resolves it). Never import from `solution/` in tests.
- **`solution/` mirrors `src/` file-for-file.** If `src/` has `index.ts` + `helpers.ts`,
  `solution/` must have both. The `TEST_TARGET=solution` plugin rewrites `/src/` →
  `/solution/` on resolved paths.
- **Stubs must be runnable**: correct exported names and full signatures (JSDoc in JS
  packages, real types in TS packages), body `throw new Error('Not implemented')`.
  In TS packages stubs must typecheck. Type-utility stubs use `type X = never // TODO`.
- Exercise folders are numbered `01-`, `02-`, … within each tier.
- **TS package alias**: the `03-typescript` package's tests import via `#ex/<tier>/<slug>`
  (e.g. `#ex/mid/03-type-narrowing`), not `../src/index.js`. The alias + tsconfig `paths`
  switch `src/`↔`solution/` per `TEST_TARGET`.
- Plain-JS packages (`01-js-core`, `02-js-async`) use `.js` + JSDoc — no TypeScript
  syntax. Everything else is strict TS.

## README.md template (per exercise)

```markdown
# <nn> — <Title>

**Difficulty**: <Mid | Senior | Staff-adjacent> · **Time box**: <30–90> min · **Topics**: <comma list>

## Statement
<2–5 paragraphs. Real-world framing, not toy phrasing. State the API to implement.>

## Requirements
<Numbered, testable requirements. Exact function signatures/behavior.>

## Edge cases you must handle
<Bulleted list — these map 1:1 to the edge-case tests.>

## Constraints
<No external libs (unless stated), complexity bounds, immutability rules, etc.>

## Example
<Short usage snippet with expected output.>

## What a senior answer looks like
<3–6 bullets: the signals the evaluator scores beyond "tests pass" — API design
choices, error semantics, complexity awareness, idiomatic constructs to reach for.>

## Run
- `pnpm vitest run <path-to-this-exercise>` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run <path>` verifies the reference.
```

## Test conventions

- Test behavior, not implementation details (no spying on internals of the stub).
- Async/timer exercises use `vi.useFakeTimers()` — no real waiting, no flaky sleeps.
- Every edge case listed in the README has at least one test.
- Tests must **fail on the stub** (Not implemented) and **pass on the solution**.

## Junior test standard

Junior exercises are NOT held to the senior test standard below, and do not invent a third
convention. Apply exactly these:

- **Layers 1–3 of the senior standard apply**: correctness across *several* representative
  values (never one lucky case); defined behavior for the tricky inputs the README pins,
  then tested; the right error *type* where the contract says something throws.
- **Layers 4–7 mostly do not.** No complexity gates (`fib(70)`-style), no `deepFreeze`
  purity walls, no resource-growth timeouts. A gate that fails opaquely teaches nothing to
  someone who hasn't got the concept yet. Use one only where the exercise's whole point is
  the optimization, and say so in the README.
- **Failure messages are the teaching mechanism.** A red test is how the learner discovers
  the gap, so assertions must point at the misunderstanding. Prefer several small focused
  tests over one composite assertion, and name each `it()` after the behavior being taught
  (`'returns a new array and leaves the input untouched'`, not `'works'`).
- **Test the teaching point directly.** If the exercise teaches value-vs-reference, a test
  must fail *specifically* when the learner mutates instead of copying — not incidentally.

The one purity check junior exercises DO use is a targeted no-mutation assertion where
immutability *is* the lesson (compare the input to a snapshot after the call), because that
misconception is the point — not a blanket `deepFreeze` wall.

## Senior test standard (js-core & js-async)

Suites here evaluate a *senior* implementation, not just "does it run." Organize each
function's tests into these layers (`describe` blocks), applying the ones that fit —
`packages/01-js-core/exercises/mid/10-recursion-basics/` is the reference exemplar.

1. **Correctness** — base cases, *several* representative/consecutive values (never one
   lucky value), larger values within the exact range.
2. **Defined behavior for tricky inputs** — pin the previously-undefined cases in the
   README, then test them: non-integer, negative, `NaN`, `±Infinity`, empty, sparse
   arrays (holes), mixed types, unicode.
3. **Input validation** — throws the *right error type* where the contract says so.
4. **Purity** — pass inputs through `deepFreeze` (from `#test-helpers`) so any mutation
   throws; optionally snapshot-compare with `expectNoMutation`.
5. **Determinism** — `expectDeterministic(fn, ...args)` — catches leaked/corrupt state
   (e.g. a memo cache that breaks across calls).
6. **Complexity / performance** — *CI-safe*: assert results on inputs only feasible **with**
   the required optimization (e.g. `fib(70)` — a naive O(2ⁿ) answer times out). No
   wall-clock budgets. Apply only where a real optimization dimension exists.
7. **Anti-pattern traps** — catch "works-for-the-sample" solutions, but only for
   **unambiguous** behaviors (traversal order, deep recursion, `NaN` handling). Do NOT
   hard-lock genuine design choices (e.g. returning references vs clones): test by content
   and let the evaluator flag the quality concern instead.

Helpers live in `tooling/test-helpers.mjs`, imported via the `#test-helpers` alias
(configured in the js-core and js-async Vitest configs): `deepFreeze`,
`expectDeterministic`, `expectNoMutation`. Tightening tests may require **minimal,
contract-driven** edits to `solution/index.js` (to stay green *and* be exemplary) and to
the README (to pin behavior); flag any change to the reference's actual behavior.

## Solution conventions

- Production-quality senior code: input validation where the statement demands it,
  no dead code, comments only for non-obvious WHY.
- `SOLUTION.md` sections: **Approach**, **Key decisions & tradeoffs**, **Complexity**,
  **What interviewers probe next** (2–4 likely follow-up questions with brief answers).

## Decision records (DECISION.md)

Exercises that hand a real design choice to the learner ship a `DECISION.md` at the
exercise root. The learner fills it in **before implementing**; the evaluator grades it
(Design judgment dimension in `ASSESSMENT_RUBRIC.md`, or as review evidence for
exercises). A defended choice the tests don't expect is a *pass* if the defense holds
and the implementation matches the recorded choice.

Template (copy verbatim into the exercise, replace the placeholders):

```markdown
# Decision record — <exercise>

## The choice
<What are you deciding between? State at least two viable options.>

## What each optimizes for
<One paragraph per option. What does it make easy, what does it make expensive?>

## Your choice and why
<The decision, and the constraint that drove it.>

## What would change your mind
<What fact about scale, traffic shape, team, or failure tolerance flips this?>

## What breaks first
<Under what conditions does your choice fail, and how would you notice?>
```

Where a test would otherwise pin one side of a handed-back decision, the suite either
accepts both defensible branches or splits into branch-keyed describes; the exercise
README says which.

## Assessments

Assessments are **closed-book, time-boxed transfer checks** — a different artifact from
exercises, with a deliberately different anatomy. They verify that concepts practised in
exercises transfer to an unfamiliar shape, so they ship **no reference solution** and part
of their test suite is **held out** from the default run.

```
<PREFIX>-assessments/<tier>/<nn>-<slug>/     # target layout (JSCORE-, JSASYNC-, TS-, …)
├── README.md              # statement, time box, allowed refs, hint accounting, pass bar
├── src/                   # stub, or the code under review/repair
├── test/
│   ├── visible.test.ts    # given to the learner, runs by default
│   └── held-out.test.ts   # evaluator-owned; runs only via `pnpm test:held-out`
├── DECISION.md            # required where the task has a real choice
└── ASSESSMENT.md          # what this probes, for the interviewer/evaluator
```

Rules:

- **No `solution/`, ever** — that is the point. Assessment trees are excluded from
  `TEST_TARGET=solution` runs in the package vitest configs (`pnpm test:solutions` must
  stay green on a fresh clone without them).
- `**/held-out.test.*` is excluded from the default vitest run; `pnpm test:held-out`
  (root script, sets `HELD_OUT=1`) includes it. Each README states that a held-out suite
  exists and which *categories* it probes — never the specifics.
- Placement assessments live at `<PREFIX>-assessments/placement/` and emit a **per-thread
  verdict** (start point per capability thread), never a single pass/fail.
- The four original assessments now live at `packages/01-js-core/JSCORE-assessments/mid/`,
  keyed to the mid exercise numbers they verify. They predate the visible/held-out split
  and keep their original single-suite anatomy.

## Package skeletons

Each package has its own `package.json` (deps pre-declared — do not add deps),
`vitest.config.ts` (imports the shared `solutionTarget` plugin), and `tsconfig.json`
extending `tsconfig.base.json`. Exercises never get their own package.json.
