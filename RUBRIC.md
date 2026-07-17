# Senior Evaluation Rubric

Shared rubric for all exercises. The evaluator agent scores each dimension 1–5 and
maps the profile to a hire signal. "Tests pass" is the entry ticket, not the bar.

## Dimensions

### 1. Correctness beyond the tests
- 5 — Handles cases the tests don't cover (concurrent calls, mutation of inputs, prototype pollution, unicode, ±0/NaN where relevant). Defensive at trust boundaries only.
- 3 — Passes tests; a reviewer can spot an untested input that breaks it.
- 1 — Passes tests by pattern-matching the assertions (hardcoded shapes, order-dependent logic).

### 2. API & code design
- 5 — Small, composable surface. Good defaults, options objects for variadic config, single responsibility per function. Naming reads like prose.
- 3 — Works, but leaks internals, uses flags where separate functions would be clearer, or over-abstracts.
- 1 — God functions, boolean traps, output params, copy-pasted branches.

### 3. Error handling & failure semantics
- 5 — Deliberate: typed/branded errors or Error subclasses with `cause`, rejects vs throws chosen consciously in async code, AbortSignal respected, no swallowed errors, cleanup on failure paths.
- 3 — Happy-path solid; errors bubble but messages are generic, edge failures leave state dirty.
- 1 — try/catch that silences, `throw 'string'`, unhandled rejections.

### 4. Asynchrony & the event loop (when applicable)
- 5 — No await-in-loop where parallelism is safe, understands microtask vs macrotask ordering, avoids race conditions (stale closures, out-of-order resolution), cancels/cleans up.
- 3 — Correct but serializes needlessly or leans on `setTimeout` where a microtask is right.
- 1 — Race conditions, floating promises, `async` used as decoration.

### 5. Complexity & performance awareness
- 5 — Chooses the right data structure (Map/Set vs array scans), states Big-O when it matters, avoids accidental O(n²), no premature optimization.
- 3 — Acceptable complexity reached accidentally, some needless copies/scans.
- 1 — Quadratic where linear is easy, JSON.parse(JSON.stringify) cloning, string-concat loops.

### 6. Idiomatic modern JS/TS
- 5 — Modern constructs where they clarify (optional chaining, `??`, destructuring, generators, `structuredClone`); in TS: inference over annotation, discriminated unions over casts, `unknown` over `any`, no non-null assertions without justification.
- 3 — Correct but dated (var/arguments, manual loops for map/filter) or TS-as-JS (types everywhere but `any` at the joints).
- 1 — Fights the language; `any` laundering; `@ts-ignore`.

### 7. Readability & maintainability
- 5 — A new teammate follows it in one pass. Comments explain WHY only. Consistent style. Guard clauses over nesting.
- 3 — Understandable with effort; some naming or nesting friction.
- 1 — Cleverness over clarity; single-letter names outside trivial lambdas.

### 8. Testing instinct (when the exercise asks for tests or the candidate adds them)
- 5 — Adds meaningful cases beyond the provided suite; tests behavior, uses fake timers correctly.
- 3 — Runs the provided suite, adds trivial cases.
- 1 — Modifies provided tests to pass.

## Hire signal mapping

| Profile | Signal |
|---|---|
| All dims ≥ 4, at least three 5s | **Strong senior — hire, may have staff signal** |
| All dims ≥ 3, majority ≥ 4 | **Senior — hire** |
| Correctness/design ≥ 3, rest mixed | **Mid — no hire for senior role** |
| Any dim = 1 on a core dimension (1–4) | **No hire** |

## Red flags (automatic score cap of 2 on the relevant dimension)

- Mutating function inputs without the contract saying so
- Swallowing errors to make tests green
- `any`/`@ts-ignore` to silence the compiler in TS exercises
- Copying the reference solution's distinctive structure verbatim (practice mode: flag as "compare honestly")
- Global mutable state where instance/closure state is called for
