# Senior JS/TS/MERN Interview Prep

A 5-day, 42-exercise preparation repo for senior JavaScript/TypeScript/MERN interviews.
Every exercise ships with a real statement, a Vitest suite (normal + edge cases), a
senior-level reference solution, and a rubric-driven evaluator agent that grades your
implementation the way a staff interviewer would.

Works both ways: as a **candidate practice gym** and as an **interviewer kit** (hand a
candidate the exercise folder minus `solution/`, grade with the agent + `RUBRIC.md`).

## Quick start

```bash
pnpm install
pnpm test:solutions        # sanity check: all reference solutions green
```

Work an exercise:

```bash
# 1. Read the exercise README
# 2. Implement in its src/ — do NOT peek at solution/
pnpm vitest packages/01-js-core/exercises/senior/01-memoize        # watch mode
pnpm vitest run packages/01-js-core/exercises/senior/01-memoize    # single run
```

Get graded (from Claude Code):

```
> evaluate my solution to packages/01-js-core/exercises/senior/01-memoize
```

The `exercise-evaluator` agent runs the tests, adversarially reads your code, scores it
against `RUBRIC.md`, and reports a hire signal with concrete evidence — including what
would break your code that the tests don't catch.

## Difficulty tiers

Every package holds `senior/` and `mid/`; the three foundational packages also hold a
`junior/` pre-mid tier under `exercises/`:

- **`senior/`** — build-it-from-scratch, deep edge-case defense (the set indexed below).
- **`mid/`** — mid-senior: usage-level, idiomatic, one rung down. Different, more
  foundational topics (use promises rather than implement one; consume utility types
  rather than build them; classes, `Map`/`Set`/`WeakMap`, decorators, hooks basics).
- **`junior/`** (`01-js-core`, `02-js-async`, `03-typescript` only) — pre-mid language
  semantics for a learner a placement assessment routed below mid. The most prescriptive
  tier: exact signatures, restrictions, worked examples, a partial scaffold, and hints.

The evaluator reads each README's `Difficulty:` tag and calibrates its hire bar to the
tier. Paths are `packages/<pkg>/exercises/<junior|mid|senior>/<nn>-<slug>/`. Indexes:
mid-senior in [`MID.md`](./MID.md), pre-mid in [`JUNIOR.md`](./JUNIOR.md). The full
learner route — placement → junior (if needed) → mid → senior — is in [`PATH.md`](./PATH.md).

**Not sure where to start?** Take a placement assessment
(`packages/<pkg>/<PKG>-assessments/placement`) — it gives a **per-thread** verdict and
points a shaky thread at the junior exercises that close the gap. See the Assessments
section below.

## Assessments (closed-book)

Separate from exercises: **assessments** are closed-book, time-boxed transfer checks with
no `solution/` folder — the evaluator agent grades them, and part of the test suite is
held out from the default run. Today four exist in `packages/01-js-core/JSCORE-assessments/mid/`,
keyed to the mid exercises they verify:

| Assessment | Verifies (mid exercises) | Format |
|---|---|---|
| `01-02-03` | array transforms, object utils, string toolkit | write your own tests first, then the evaluator adds adversarial ones |
| `04-closures` | closures & factories | one-shot gate suite |
| `05-currying-partial` | currying / partial application | argument-binding suite |
| `09-10-functional-recursion` | functional helpers + recursion | weighted rubric + required written explanation |

Assessment suites run with your normal `pnpm vitest run <path>`; held-out suites (where
present) run via `pnpm test:held-out`. Assessments are excluded from `pnpm test:solutions`
by design — there is no reference solution to verify. See `CONVENTIONS.md` § Assessments.

## The 5-day plan (senior tier)

| Day | Package | Focus | Exercises |
|---|---|---|---|
| **1** | `packages/01-js-core` | JS fundamentals: closures, `this`, prototypes, coercion, iterables, event loop | 10 |
| **2** | `packages/02-js-async` | Async mastery: promises from scratch, combinators, concurrency control, cancellation | 8 |
| **3** | `packages/03-typescript` | TS at senior level: generics, conditional/mapped/template-literal types, narrowing, branded types | 8 |
| **4** | `packages/04-node-express` + `packages/05-mongodb` | Node streams, Express middleware/API design, Mongo aggregations, indexes, transactions | 5 + 4 |
| **5** | `packages/06-react` + `packages/07-capstones` | React 19 (hooks, actions, `use()`, performance) + two integration capstones | 5 + 2 |

Suggested rhythm per day: ~45 min per exercise time-boxed, then run the evaluator, read
its report, only then read `solution/SOLUTION.md` and its "What interviewers probe next".

## Exercise index

### Day 1 — `01-js-core` (plain JS)
| # | Exercise | Tests you on |
|---|---|---|
| 01 | `01-memoize` | Closures, cache invalidation (TTL + LRU), argument identity |
| 02 | `02-bind-call-apply` | `this` binding rules, implementing `bind` incl. `new` semantics |
| 03 | `03-new-and-prototypes` | Prototype chain, `new` from scratch, `instanceof` from scratch |
| 04 | `04-deep-equal` | Coercion traps, NaN/±0, cycles, Maps/Sets/Dates/RegExp |
| 05 | `05-deep-clone` | Structured cloning, cycles, prototype preservation |
| 06 | `06-lazy-iterables` | Iterator protocol, generators, lazy evaluation |
| 07 | `07-microtask-batcher` | Event loop: microtask vs macrotask, call coalescing |
| 08 | `08-array-toolkit` | Array internals, sparse arrays, stable grouping without libs |
| 09 | `09-redux-store` | Redux from scratch: `createStore`, `combineReducers`, `applyMiddleware`, thunk |
| 10 | `10-signals` | Reactive signals: dependency tracking, `batch`, glitch-free diamonds, cleanup |

### Day 2 — `02-js-async` (plain JS)
| # | Exercise | Tests you on |
|---|---|---|
| 01 | `01-promise-from-scratch` | Promise state machine, then-chaining, thenable adoption |
| 02 | `02-promise-combinators` | `allSettled`/`any`/`race` semantics, AggregateError |
| 03 | `03-async-pool` | Bounded concurrency, order preservation, fail-fast vs collect |
| 04 | `04-retry-with-backoff` | Exponential backoff + jitter, AbortSignal, retryable predicates |
| 05 | `05-debounce-throttle` | Timer control, leading/trailing edges, cancel/flush |
| 06 | `06-event-emitter` | Listener lifecycle, `once`, unsubscribe, error events, leak safety |
| 07 | `07-middleware-compose` | Koa-style composition, async onion model, double-`next()` guard |
| 08 | `08-async-generators` | `for await`, paginated APIs, backpressure-friendly consumption |

### Day 3 — `03-typescript` (strict TS, runtime + type-level tests)
| # | Exercise | Tests you on |
|---|---|---|
| 01 | `01-generic-collections` | Generic constraints, inference, `keyof`, return-type precision |
| 02 | `02-utility-types` | Mapped + conditional types, recursion (`DeepPartial`, `RequireAtLeastOne`) |
| 03 | `03-template-literal-routes` | Template literal types, `infer`, typed route params |
| 04 | `04-discriminated-unions` | State machines, exhaustiveness with `never` |
| 05 | `05-parse-dont-validate` | Type guards, assertion functions, `unknown` at boundaries |
| 06 | `06-typed-event-emitter` | Generic event maps, method overloads, variance |
| 07 | `07-branded-types` | Nominal typing, smart constructors, unit safety |
| 08 | `08-typed-compose` | Higher-order function typing, tuple inference, `Awaited` from scratch |

### Day 4 — `04-node-express` + `05-mongodb` (TS)
| # | Exercise | Tests you on |
|---|---|---|
| 04/01 | `01-streams-pipeline` | Transform streams, backpressure, `pipeline` error handling |
| 04/02 | `02-auth-middleware` | Middleware order, async error propagation, token verification (node:crypto) |
| 04/03 | `03-rest-crud` | API design, zod validation, pagination/filtering, status-code semantics |
| 04/04 | `04-rate-limiter` | Sliding-window limiting, per-key state, standard headers |
| 04/05 | `05-graceful-shutdown` | Server lifecycle, in-flight tracking, SIGTERM handling |
| 05/01 | `01-repository` | CRUD repository pattern, projections, bulk ops |
| 05/02 | `02-aggregations` | `$group`/`$lookup`/`$unwind`/`$facet` pipelines |
| 05/03 | `03-indexes-and-explain` | Index design, `explain()` plans, covered queries |
| 05/04 | `04-transactions` | Multi-doc transactions, sessions, idempotent transfers |

### Day 5 — `06-react` (React 19) + `07-capstones`
| # | Exercise | Tests you on |
|---|---|---|
| 06/01 | `01-race-safe-hooks` | Custom hooks, cleanup, AbortController, stale-response races |
| 06/02 | `02-actions-optimistic` | React 19 `useActionState` + `useOptimistic`, form actions |
| 06/03 | `03-compound-components` | Context, composition, accessible keyboard navigation |
| 06/04 | `04-render-performance` | Fixing re-render storms: memo, stable identities, key bugs |
| 06/05 | `05-use-suspense` | React 19 `use()`, Suspense, error boundaries |
| 07/01 | `01-job-queue` | Design capstone: priorities, retries, concurrency, events |
| 07/02 | `02-typed-api-client` | End-to-end typing: shared zod schemas, Express + typed fetch client |
| 07/03 | `03-resilient-pipeline` | Integrative capstone: queue + typed client + service, fault injection, retries, idempotency (underdetermined spec, invariant-graded) |

## Repo mechanics

- **Tests target `src/` by default** (your code). `pnpm test:solutions` re-points every
  test at `solution/` via `tooling/solution-target.mjs`, keeping references verified.
- **Solve in JS *or* TS (js-core & js-async)**: those two packages ship both a
  `src/index.js` and a `src/index.ts` stub. Delete the `// @unsolved` line from the one
  you pick; the suite runs whichever you unmarked, and a TypeScript solution is
  additionally type-checked (`pnpm --filter @interview/<pkg> typecheck`). The other five
  packages are TypeScript-only. See `CONVENTIONS.md`.
- **`CONVENTIONS.md`** — exercise anatomy; read it before adding exercises.
- **`RUBRIC.md`** — the scoring dimensions and hire-signal mapping used by the evaluator.
- **MongoDB**: tests use `mongodb-memory-server` (first run downloads a mongod binary —
  give it a minute). No Docker required.
- **Interviewer mode**: give candidates a copy without `solution/` folders
  (`rsync -a --exclude solution/ --exclude SOLUTION.md . ../candidate-copy`).
