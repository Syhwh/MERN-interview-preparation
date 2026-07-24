# Decision record — senior/01 Job Queue

## The choice
When a job fails and is waiting out its backoff delay before the next attempt, does it
**hold** one of the N concurrency slots, or **release** it so a different queued job can
run during the wait?

- **Hold the slot** — a job in backoff still counts against `concurrency`. The slot is
  occupied from first attempt until final success/failure.
- **Release the slot** — a backing-off job returns to a waiting state; the freed slot runs
  the next queued job, and the backing-off job re-competes for a slot when its delay
  elapses.

The suite's concurrency and backoff tests do not, on their own, pin this — so it is a
genuine design decision, not a detail the tests dictate.

## What each optimizes for
**Hold** optimizes for *simplicity and bounded worst-case*: the accounting is trivial (a
slot is busy from add to settle), ordering is easy to reason about, and a burst of
failures can never admit more than N jobs' worth of concurrent *work*. The cost:
throughput — a slot sits idle during every backoff, so a few flaky jobs can stall the
whole queue while healthy jobs wait behind them.

**Release** optimizes for *throughput and fairness*: backoff delays don't waste
capacity, and healthy jobs aren't blocked by flaky ones. The cost: real complexity — you
now have a third state (waiting-for-retry vs waiting-for-slot), re-entry into the scheduler,
and subtler ordering and idle/drain semantics to keep correct.

## Your choice and why
<The decision, and the constraint that drove it. Whichever you pick, your own tests should
demonstrate the slot behavior under a failing-job-plus-queued-job scenario — the shipped
suite doesn't observe it, so make yours do so.>

## What would change your mind
<How flaky are jobs expected to be? How long are the backoffs relative to job duration?
Is head-of-line blocking acceptable, or is throughput under partial failure the priority?>

## What breaks first
<Hold: a handful of slow-retrying jobs starves the queue — how would you notice? Release:
where does the extra state machine let ordering, the idle event, or the drain go wrong?>
