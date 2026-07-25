# Decision record — mid/04 Basic Relationships

## The choice
Two independent modeling decisions sit behind these two functions:

1. **Storage model — embed vs reference.** The order/customer link can be **referenced**
   (an order stores `customerId`; the customer name lives once in `customers`, joined at
   read time via `$lookup` or an app-side `Map`) or **embedded** (each order carries a
   snapshot `customerName`, no join at read time).
2. **Orphan policy — drop vs preserve.** An order whose `customerId` matches no customer
   can be **dropped** (inner-join semantics — the row vanishes) or **preserved**
   (left-join semantics — the row stays with a `null`/placeholder customer name).

## What each optimizes for
**Reference** optimizes for *write-side truth*: the customer name exists in exactly one
place, so a rename is one update and can never leave two orders disagreeing. The cost is a
join on every read — a `$lookup` (server-side hash/index join) or a second query plus an
in-memory `Map`, and the read is only as fast as that join. **Embed** optimizes for
*read-side locality*: the reporting row is one document, no join, no second collection
touched — but the name is now duplicated across every order, a rename must fan out to all
of them, and a stale copy is a correctness bug waiting to happen. Embed suits an immutable
snapshot (the customer name *as it was at order time*); reference suits a live "current
name" view. **This exercise fixes reference** — the fixture seeds two collections and both
functions join them — so the tests grade the join, and embed-vs-reference is the reasoning
you record here rather than something the suite can observe.

**Drop** optimizes for *a clean report*: every row has a real customer, so downstream code
never branches on a missing name — at the cost of silently hiding orphaned orders (a
deleted customer makes revenue disappear from the screen). **Preserve** optimizes for
*not losing rows*: the orphaned order still shows its amount (so the total still balances)
with an "unknown customer" marker — at the cost of a nullable name every consumer must
handle. **This exercise fixes drop** (plain `$unwind` with no `preserveNullAndEmptyArrays`;
`joinManually` skips unmatched orders) and, critically, requires **both functions to agree
exactly** — so the tests grade the inner-join outcome, and preserve-vs-drop is the tradeoff
you defend here.

## Your choice and why
<For each decision, name the option you'd take for a live reporting screen and the
constraint that drove it. If you'd preserve orphans instead of dropping, say what the
`null`-customer row should render as and why the total-balances argument outweighs the
clean-report one.>

## What would change your mind
<What fact about rename frequency, customer-deletion policy, read/write ratio, or whether
the name is a live value vs an order-time snapshot flips embed↔reference or drop↔preserve?>

## What breaks first
<Under what conditions does your choice fail, and how would you notice — a renamed
customer showing a stale name on old orders? revenue silently missing from the report when
a customer is deleted?>
