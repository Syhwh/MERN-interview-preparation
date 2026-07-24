# Decision record — senior/03 Indexes and `explain()`

> **Required, and fill it in _before_ you write `ensureEventIndexes`.** The README no
> longer prints the answer index — designing it, and defending the key order, is the
> exercise. The `explain()` assertions grade whether your design works; this file is where
> the field-order reasoning lives.

## The choice
The page query (`findUserEventsPage`) touches three fields — `userId`, `type`, `createdAt` —
and a single compound index over those three fields serves it, but **the key order is the
decision**. Three fields admit six orderings; only the one that matches the query's access
pattern gives an `IXSCAN` with no blocking `SORT` and a `totalDocsExamined` within a small
multiple of `limit`. The tool for picking it is the **ESR rule** — order the keys
**Equality, then Sort, then Range** — which first requires you to classify each field:

- Which field(s) does the query match by **equality**?
- Which field supplies the **sort** order (and in which direction)?
- Which field is a **range** bound?

A second decision rides alongside: `countEventsByType` must be a *covered* `COUNT_SCAN`
(zero documents examined). Decide whether the compound index can cover it or whether a
second, narrower index is needed — and, since every extra index taxes every write, justify
the total number of indexes you create.

## What each optimizes for
Putting the **equality** fields first pins the scan to a single contiguous slice of the
index; putting the **sort** field immediately after that means the index order already *is*
the requested order, so the plan reads the slice and stops at `limit` with no in-memory
`SORT`; putting the **range** field last lets it trim the ends of that already-ordered
slice. Get the order wrong and the plan pays for it visibly: a range or low-selectivity
field ahead of the sort field forces MongoDB to gather matches and sort them in memory (a
blocking `SORT` stage — an assertion failure here) or to examine far more documents than
`limit`, because the index can no longer walk straight to the newest matching rows. The
covered-count index optimizes for answering from keys alone — a `COUNT_SCAN` reads index
entries and never touches a document — at the cost of one more index to maintain on write.

## Your choice and why
<Write the compound index key order you chose (all three fields, with directions) and its
name, and justify it **field by field**: which field is Equality / Sort / Range and why it
sits where it does. State the second index (if any) and what makes `countEventsByType`
covered. Name the constraint that drove the total index count.>

## What would change your mind
<What flips the key order or the index set — a new query shape (sort by a different field?
a range on `type`?), a covered projection you'd want to add, a write rate that makes a
second index too expensive to justify?>

## What breaks first
<Under what conditions does your design fail, and how would you notice — a `SORT` stage
appearing in `explain()`? `totalDocsExamined` climbing past `limit * 2`? the count query
examining documents instead of a clean `COUNT_SCAN`?>
