# Decision record — senior/03 REST CRUD

## The choice
Two decisions this endpoint forces, both to be made and recorded **before** you implement:

1. **Pagination model** — offset (`?page=&limit=`, `skip`/`limit` under the hood) vs
   cursor (`?after=<opaque>`, a `WHERE (sortKey, id) > (…)` range scan).
2. **Deleted-cursor policy** — when a client holds a cursor whose anchor row has since
   been deleted, does the next page (a) resume correctly from where that row *would* have
   been, (b) return an error telling the client to restart, or (c) silently skip/repeat
   rows?

## What each optimizes for
**Offset** optimizes for *simplicity and random access* — "jump to page 7" is trivial,
and the implementation is a one-liner. It degrades on deep pages (`skip` is O(offset))
and is unstable under concurrent inserts/deletes: rows shift between pages.

**Cursor** optimizes for *stability and scale* — page size stays O(limit) at any depth and
insertions don't shift the window. The cost: no random access, an opaque token to encode
and validate, and the deleted-anchor problem below. A **composite** `(createdAt, id)`
cursor resolves the deleted-anchor case that a bare-`id` cursor cannot — because the range
predicate no longer depends on the deleted row still existing.

## Your choice and why
<The decision, and the constraint that drove it. If you chose a bare-id cursor, state
explicitly what happens when the anchor row is deleted — the tests and your reviewers
will probe exactly that.>

## What would change your mind
<What fact about dataset size, page-depth distribution, write rate, or client needs
(random access? infinite scroll?) flips this?>

## What breaks first
<Under what conditions does your choice fail, and how would you notice — a deep-page
latency spike? a duplicated or skipped row after a concurrent delete?>
