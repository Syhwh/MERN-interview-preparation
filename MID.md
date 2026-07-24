# Mid-Senior Tier — Exercise Index

93 exercises one rung below the senior set: usage-level and idiomatic, 20–45 min each.
Different, more foundational topics than `senior/` — you *use* promises here rather than
implement one, *consume* utility types rather than build them, and cover classes,
`Map`/`Set`/`WeakMap`, iterators, decorators, and everyday React.

Paths: `packages/<pkg>/exercises/mid/<nn>-<slug>/`. Same 5-file anatomy as the senior
tier (README, failing stub, `normal`+`edge` tests, reference solution, `SOLUTION.md`).
Tags in this tier are now honest rather than uniform: each README carries
`Difficulty: Mid` or `Difficulty: Mid-Senior` matching the exercise's actual demand,
and the evaluator calibrates its hire bar to the tag (a clean, idiomatic, correct
solution is a "hire" at the exercise's stated level).

Work one:

```bash
pnpm vitest run packages/01-js-core/exercises/mid/01-array-transforms
# grade it:  > evaluate my solution to packages/01-js-core/exercises/mid/01-array-transforms
```

## 01-js-core (28) — JS fundamentals + data structures

**General (01–10)**: `01-array-transforms` (sumBy/maxBy/countBy/pluck/sortByKey) ·
`02-object-utils` (pick/omit/merge/getPath/mapValues) · `03-string-toolkit`
(slugify/truncate/template) · `04-closures-and-factories` (counter/once/toggle) ·
`05-currying-partial` · `06-flatten-and-count` · `07-number-and-math`
(clamp/roundTo/range) · `08-date-utils` (UTC add/diff/format) · `09-functional-helpers`
(pipe/compose/memoize/negate) · `10-recursion-basics` (factorial/fib/deepSum/tree)

**Structures & classes (11–20)**: `11-classes-basics` (private `#fields`) ·
`12-inheritance-and-super` · `13-map-usage` · `14-set-operations` ·
`15-weakmap-weakset` (private state, object-keyed cache) · `16-iterators-and-symbols`
(`Symbol.iterator`) · `17-generators-basics` (range/zip/enumerate/chunk) ·
`18-linked-list` · `19-stack-queue` (Stack/Queue/MinStack) · `20-lru-cache` (Map-based)

**Caching (21)**: `21-memoize-basic` (memoize + lazy TTL + custom resolver, no LRU —
the step below `senior/01-memoize`)

**State & reactivity (22–23)**: `22-redux-store-basic` (`createStore` + `combineReducers`
from scratch) · `23-signals-basic` (`signal`/`computed`/`effect` with auto dependency
tracking) — senior versions add middleware and glitch-free batching respectively

**Recursion (24–28)**: `24-recursion-counting` (tree recursion: countDeep/maxDepth) ·
`25-recursion-factorial` (naive + tail + trampoline/BigInt, stack-safe) ·
`26-recursion-number-printing` (range/numberToWords/pyramid, no loops) ·
`27-recursion-array-sum` (linear/tail/deep + trampoline for huge arrays) ·
`28-recursion-nested-walk` (deepEntries/deepMap/findPath/flatten with path threading)

## 02-js-async (18) — using promises, timing & events

`01-promisify` · `02-fetch-with-timeout` (Promise.race) · `03-series-vs-parallel` ·
`04-poll-until` · `05-promise-all-basics` (all/allSettled/any) · `06-simple-task-queue`
(concurrency 1) · `07-dedupe-inflight` (single-flight) · `08-batch-loader` (mini
DataLoader) · `09-async-retry-basic` (fixed delay) · `10-throttle-async` (concurrency limiter)

**Timing (11–13)**: `11-debounce-basic` (trailing + optional leading, cancel/flush) ·
`12-throttle-basic` (time-based leading + trailing — contrast with `10`'s concurrency
limiter) · `13-debounce-throttle-basic` (both together, when-to-use-which)

**Events (14–15)**: `14-event-emitter-basic` (build your own on/once/off/emit) ·
`15-node-event-emitter` (use Node's `node:events` API + `events.once` promise)

**Senior on-ramps (16–18)**: `16-microtask-ordering` (microtask vs macrotask, `await`
scheduling — feeds `senior/07-microtask-batcher` in js-core + `senior/01-promise-from-scratch`) ·
`17-async-iteration` (`async function*`, `for await`, lazy pull, `.return()` cleanup —
feeds `senior/08-async-generators`) · `18-callback-composition` (the `next()`/onion
continuation shape — feeds `senior/07-middleware-compose`)

## 03-typescript (20) — fundamentals + classes/decorators

**Fundamentals (01–10)**: `01-basic-generics` · `02-type-narrowing` (guards) ·
`03-using-utility-types` (Partial/Pick/Omit/Record) · `04-function-types` (overloads) ·
`05-readonly-and-const` · `06-unions-and-exhaustiveness` (assertNever) ·
`07-index-signatures` · `08-typed-config` · `09-tuples-and-rest` · `10-keyof-and-lookup`

**Classes & decorators (11–20)**: `11-classes-and-interfaces` (abstract/implements) ·
`12-generic-classes` (Result/Box) · `13-access-modifiers` (parameter properties) ·
`14-method-decorators` · `15-class-decorators` · `16-accessor-and-field-decorators` ·
`17-mixins` · `18-generic-constraints` · `19-factory-pattern-typed` ·
`20-builder-pattern-typed`. *Decorators are TC39 stage-3 (standard) — no `experimentalDecorators`.*

## 04-node-express (7)

`01-basic-router` (manual validation) · `02-error-handling` (HttpError/asyncHandler) ·
`03-query-and-pagination` · `04-request-logger` (`res.on('finish')`) · `05-env-config` ·
`06-buffers-and-streams` (Buffer/encoding/backpressure, line-splitting Transform — feeds
`senior/01-streams-pipeline`) · `07-server-lifecycle` (`http.Server` listen/close,
connection tracking, signals — feeds `senior/05-graceful-shutdown`)

## 05-mongodb (6)

`01-basic-crud` · `02-query-operators` (`$in`/`$regex`/`$or`) · `03-simple-aggregation`
(`$group`) · `04-basic-relationships` (`$lookup`) · `05-indexes-basics` (unique index + explain) ·
`06-optimistic-concurrency` (guarded updates + filter-as-guard, no transactions — feeds
`senior/04-transactions`)

## 06-react (12) — React 19

`01-controlled-forms` · `02-fetch-effect` (loading/error/cleanup) · `03-list-crud` ·
`04-custom-hooks-basics` (useToggle/useLocalStorage) · `05-context-basics` ·
`06-use-reducer-basics` · `07-derived-state` (avoid state-sync anti-pattern) ·
`08-conditional-lists` (keys/highlight/empty) · `09-portal-and-modal` (`createPortal`,
focus) · `10-component-composition` (slots + render props) · `11-suspense-basics`
(suspend/resolve/error render flows, the `use()` model — feeds `senior/05-use-suspense`) ·
`12-actions-basics` (`useActionState`/`useFormStatus`/optimistic — feeds
`senior/02-actions-optimistic`)

## 07-capstones (2)

`01-url-shortener` (validation, redirect, stats) · `02-mini-typed-client` (shared zod
contract + Express + typed `Result` client)

## Assessments

After finishing a cluster of mid exercises, take its closed-book assessment (no
`solution/`, evaluator-graded, part of the suite held out). Currently in
`packages/01-js-core/JSCORE-assessments/mid/`: `01-02-03`, `04-closures`, `05-currying-partial`,
`09-10-functional-recursion` — each keyed to the mid exercise numbers it verifies. See
the Assessments section in the root README and `CONVENTIONS.md`.
