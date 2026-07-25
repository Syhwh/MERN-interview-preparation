# Decision record — senior/03 Async Pool: fail-fast vs settle

## The choice
When a worker rejects mid-run, the pool must commit to a completion contract. This
exercise ships **both** as separate exports with **different return shapes**, so
the decision is not "which do I build" but *which one a given call site reaches
for* — and why the two shapes can't be collapsed into one:

- **`asyncPool` (fail-fast)** — the first rejection (or synchronous throw) rejects
  the whole pool immediately; pending results are discarded and **no new workers
  start**. Resolves with a bare results array in input order. One error, surfaced
  fast, at the call's single `await`/`.catch`.
- **`asyncPoolSettled` (collect-all)** — never rejects; runs every item and
  resolves with `allSettled`-style records (`{status,value}` / `{status,reason}`)
  in input order. A failure is data in the ledger, not control flow.

## What each optimizes for
**Fail-fast** optimizes for *"the whole batch is one transaction"* — if any row of
a 2M-row migration fails, hammering the API with the remaining 1.9M calls is waste
at best and corruption at worst. You want to stop, report, and let an operator fix
and retry. The cost: the results that *did* succeed are thrown away (unless you
thread them out separately), and one flaky item aborts an otherwise-healthy batch.

**Collect-all** optimizes for *"partial success is the expected outcome"* — a bulk
enrichment where 3 of 10,000 rows 404 and you want the 9,997 successes **plus** a
manifest of the failures to retry. It trades the early exit (you pay for every
call even after you know some failed) for a complete per-item ledger and a single
code path that never throws. Note both variants keep the *same* bounded-concurrency
and lazy-pull engine — only the settlement policy differs.

## Your choice and why
<For a named real workload of yours, which export do you reach for — and what
property of that workload (idempotency, cost per call, whether one failure
invalidates the rest) drove it?>

## What would change your mind
<You picked one. What change in failure cost, retry strategy, or downstream
consistency flips you to the other? Would a retry-with-backoff layer *above* the
pool change the answer — and if so, which variant does that layer want underneath
it?>

## What breaks first
<Fail-fast discards in-flight successes the instant one worker rejects; settle pays
full cost even when the first item already doomed the batch. Which of those
failure modes bites *your* choice first, and how would you detect it in production
(unhandled-rejection logs? a stuck retry queue? silent data loss)?>
