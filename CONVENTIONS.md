# Exercise Conventions

Every exercise in this repo follows the exact same anatomy. Tooling, the evaluator
agent, and the test-target switch all depend on it — do not deviate.

## Tiers

Exercises are split by difficulty tier under each package's `exercises/` directory:

- `exercises/senior/` — the senior set (build-it-from-scratch, deep edge-case defense).
- `exercises/mid/` — the mid-senior set (usage-level, idiomatic, one rung below senior).

Both tiers share the identical anatomy and tooling below. Each exercise README carries
a `Difficulty:` tag (`Mid-Senior` or `Senior` / `Staff-adjacent`) that the evaluator
reads to calibrate its hire-signal bar.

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

- Two top-level `describe` blocks: `normal cases` and `edge cases`.
- Test behavior, not implementation details (no spying on internals of the stub).
- Async/timer exercises use `vi.useFakeTimers()` — no real waiting, no flaky sleeps.
- Every edge case listed in the README has at least one test.
- Tests must **fail on the stub** (Not implemented) and **pass on the solution**.

## Solution conventions

- Production-quality senior code: input validation where the statement demands it,
  no dead code, comments only for non-obvious WHY.
- `SOLUTION.md` sections: **Approach**, **Key decisions & tradeoffs**, **Complexity**,
  **What interviewers probe next** (2–4 likely follow-up questions with brief answers).

## Package skeletons

Each package has its own `package.json` (deps pre-declared — do not add deps),
`vitest.config.ts` (imports the shared `solutionTarget` plugin), and `tsconfig.json`
extending `tsconfig.base.json`. Exercises never get their own package.json.
