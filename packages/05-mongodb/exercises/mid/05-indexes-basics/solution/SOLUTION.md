# Solution notes — Index Basics

## Approach

1. **`ensureEmailIndex`** — `createIndex({ email: 1 }, { unique: true, name: 'uniq_email' })`.
   A single unique index does double duty: it enforces the no-duplicate-email invariant
   *and* serves the equality lookup. `createIndex` is idempotent for a matching
   spec+options, so re-calling it is a no-op — no "does it exist?" guard needed.
2. **`findByEmail`** — a plain `findOne({ email })`. The equality predicate on the indexed
   field is exactly what the btree is for.
3. **`explainEmailQuery`** — `find({ email }).explain('executionStats')`. The
   `executionStats` verbosity actually *runs* the query and reports the plan the server
   executed, plus docs examined — the honest signal, versus `queryPlanner` which only
   describes the candidate plan.
4. **`planUsesIndex`** — deep-searches the explain tree for a stage named `IXSCAN`. An
   indexed equality produces `FETCH → IXSCAN`; a scan produces `COLLSCAN`. Walking the whole
   tree instead of reaching into `winningPlan.inputStage.stage` keeps it robust to the
   nesting changes between server versions (`queryPlan` wrappers, sharding stages, etc.).

## Key decisions & tradeoffs

- **The index *is* the uniqueness guarantee.** A pre-flight `findOne` then `insert` is racy:
  two concurrent requests both see "no existing email" and both insert. Only the unique
  index closes that window; a violation surfaces as server error **11000**, which is the
  stable contract to catch (never the message string).
- **`unique: true` also gives us the fast lookup for free.** No separate non-unique index is
  needed — the unique index is an ordinary btree with a constraint attached.
- **`explain('executionStats')` over `queryPlanner`.** For proving an index is used *and*
  that it's selective (few docs examined), you want the numbers from a real run. For this
  exercise the stage name suffices, but executionStats is the habit to build.
- **Deep-search the plan.** The exact path to the leaf stage has moved between 4.x, 6.x, and
  7.x. Collecting every `stage` value and checking for `IXSCAN` is version-proof and reads
  clearly.

## Complexity

- `findByEmail`: O(log n) btree lookup once the index exists; O(n) COLLSCAN without it.
- `ensureEmailIndex`: O(n log n) to build the first time; a no-op afterward.
- `planUsesIndex`: O(size of the explain document) — tiny and bounded.

## What interviewers probe next

- *"Unique index vs application check — why the index?"* — Concurrency. The check-then-act
  has a TOCTOU race; the index is enforced atomically by the storage engine.
- *"When would the email lookup still COLLSCAN despite the index?"* — A non-equality that the
  index can't serve (a leading-wildcard `$regex`), a query on a *different* field, or a
  collation mismatch between the query and a collated index.
- *"What does `executionStats` tell you that `queryPlanner` doesn't?"* — `totalDocsExamined`
  vs `nReturned`: a plan can *use* an index yet still examine far too many documents (a bad
  index or non-selective predicate). Stage name alone isn't the whole story.
- *"Compound index order?"* — Out of scope here; the ESR (Equality, Sort, Range) rule is the
  senior follow-up exercise.
