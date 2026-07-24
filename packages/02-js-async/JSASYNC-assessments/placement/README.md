# Placement — js-async

**Difficulty**: Placement · **Time box**: 45 min · **Topics**: promise chaining, sequential vs parallel execution, async/await error handling

## Statement

Before the js-async **mid** tier, place yourself. Three threads separate pre-mid from mid,
and all three are about *how promises sequence and fail*, not clever abstractions. Implement
all six functions in `src/index.js`. Each thread is graded **independently** — no single
pass/fail. Exact signature, an example, and the restriction for every function are below;
you should never have to guess what is asked. Timing-sensitive tests use fake timers, so
your solution is measured by *shape* (sequential vs parallel), never wall-clock luck.

## The three threads

### Thread 1 — promise-chaining

**`getUserBadge(api, userId)`** → look up a user, then their team, and resolve
`"<user.name> @ <team.name>"`. Call `api.getUser(userId)` first, then
`api.getTeam(user.teamId)`. **Return the chain** (the caller must `await`/`.then` it), and
if either call rejects, your promise rejects with **that same error, unchanged**, so one
`.catch` sees it.
```js
// getUser('u1') → { id:'u1', name:'Ana', teamId:'t1' };  getTeam('t1') → { id:'t1', name:'Red' }
await getUserBadge(api, 'u1')   // → 'Ana @ Red'
```

**`sequenceSteps(initial, steps)`** → thread `initial` through `steps`, each
`(value) => Promise<next>` (or a plain value); step n+1 gets step n's resolved result.
Empty `steps` → `initial`. If a step rejects/throws, **later steps never run** and the
rejection propagates.
```js
await sequenceSteps(2, [x => x + 1, async x => x * 10])   // → 30
await sequenceSteps(5, [])                                // → 5
```

### Thread 2 — sequential-vs-parallel

**`runSequential(tasks)`** → run `() => Promise` factories one at a time (each starts only
after the previous resolves); resolve results in input order; total time = **sum**.
**`runConcurrent(tasks)`** → invoke every factory immediately; resolve results in **input
order** (not completion order); total time = **max**. Empty input → `[]` for both.
```js
// each task takes 100ms
await runSequential([t1, t2, t3])  // → [r1, r2, r3]  after ~300ms
await runConcurrent([t1, t2, t3])  // → [r1, r2, r3]  after ~100ms
```
A test fails a `runConcurrent` that serializes, and a `runSequential` that parallelizes —
the *timing shape* is the point.

### Thread 3 — await-error-handling

**`attempt(fn)`** → call `fn` and capture the outcome **without ever rejecting**: success →
`{ ok:true, value }`; sync throw → `{ ok:false, error, kind:'sync' }`; rejected promise →
`{ ok:false, error, kind:'async' }`. `error` is the **original** value, never wrapped.
**`withCleanup(task, cleanup)`** → await `task()`, then always run+await `cleanup()` (on
success and failure); resolve the task's value on success, or **reject with the task's
original error** after cleanup on failure — never swallow it.
```js
await attempt(() => 42)                         // → { ok:true, value:42 }
await attempt(() => { throw new Error('x') })    // → { ok:false, error:Error('x'), kind:'sync' }
await attempt(async () => { throw 'y' })         // → { ok:false, error:'y', kind:'async' }
```

## Rules

- **Closed-book**: no docs, no MDN, no search, no AI, no peeking at exercises or solutions.
- 45 minutes on a timer. Run the visible tests as often as you like.
- **Do not modify the tests.** Plain modern JS (ESM), no external libraries.
- Do not swallow or re-wrap errors where the contract says to preserve them — a test checks
  the exact error identity.

## Your result — a verdict per thread (never one pass/fail)

- **Confident** — all visible **and** held-out tests for that thread green → start that
  thread at **`exercises/mid/01`**.
- **Shaky** — do the **junior** exercises for that thread first, then **re-take**:

  | Shaky thread | Do these first |
  |---|---|
  | promise-chaining | `exercises/junior/02-promise-chaining`, then `03-async-await-basics` |
  | sequential-vs-parallel | `exercises/junior/04-sequential-vs-parallel` |
  | await-error-handling | `exercises/junior/05-try-catch-await` |

A **held-out suite exists** — evaluator-owned, probing the same threads with harder variants
in these categories: rejection propagation under chaining, timing shape under fake timers,
cleanup on failure paths. Specifics are intentionally not documented.

## Run

- `pnpm vitest run packages/02-js-async/JSASYNC-assessments/placement` — visible suite.
- `pnpm test:held-out` — the evaluator runs the held-out suite after your time box ends.

## Re-placement

If a thread came out shaky: do its junior exercises, then retake. The evaluator rotates the
held-out probes between sittings, so a retake measures the concept, not memory of the probe.
