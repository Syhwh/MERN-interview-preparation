# Solution notes — Tasks REST Resource

## Approach

Two seams, kept clean:

1. **The repo interface is the contract.** `TaskRepo` is `Promise`-based and knows
   nothing about HTTP; the in-memory implementation is a `Map<string, Task>` plus a
   sort. Routes depend only on the interface, so swapping in Postgres is a new
   `create*Repo` and zero route edits. Ordering (`createdAt`, then `id`) and cursor
   resolution live in the repo, because they're storage concerns — a SQL version would
   express them as `ORDER BY created_at, id` and a `WHERE (created_at, id) > (...)`
   keyset predicate.

2. **zod validates only at the edge.** One schema per operation, composed from shared
   field schemas (`titleSchema`, `prioritySchema`, `tagsSchema`) so the rules aren't
   copy-pasted. `.strict()` rejects unknown keys; `.default()` supplies `priority`/`tags`;
   `z.coerce.number()` turns query strings into validated integers; the patch schema is
   `.partial().refine(len > 0)` to enforce "at least one field". `safeParse` +
   a `{ path, message }` mapping produces the exact envelope clients program against —
   not zod's nested `.format()` output.

Everything funnels through one 4-arg error handler: the repo's `InvalidCursorError` →
400, body-parser's tagged `SyntaxError` → 400 "Malformed JSON body", anything else →
sanitized 500. Async routes throw freely because **Express 5 forwards rejected
promises to the error handler natively** — no `catchAsync` wrapper, no per-route
try/catch.

## Key decisions & tradeoffs

- **Cursor vs offset pagination**: offset (`?page=3`) double-serves or skips rows when
  concurrent inserts/deletes shift the window. A keyset cursor (the last id seen) is
  stable against writes. The cost is losing random page access and needing a total
  order — hence the explicit `id` tie-breaker, since `createdAt` alone collides within
  a millisecond.
- **Deleted-cursor behavior**: if the row a cursor points at is gone, the honest
  answers are "400, restart pagination" or "resume from where it *would* have been".
  I chose the explicit 400 (`InvalidCursorError`) because silently resuming hides data
  drift from the client; a production API might instead encode `(createdAt, id)` in the
  cursor so resumption survives deletion. Documented, not accidental.
- **DELETE returns 204 even for a missing id**: DELETE is idempotent by REST
  definition — the post-condition ("no task with this id") holds either way. The repo
  still returns a boolean so a caller who *wants* existence info can have it, but the
  route deliberately ignores it.
- **201 + `Location`**: the created-resource conventions, so clients can follow the
  header instead of reconstructing the URL.
- **Copying `tags` on the way in and out of the repo**: prevents the caller's array
  (or a later mutation of it) from aliasing stored state — the in-memory store is the
  one place that bug hides until you have a real DB.
- **`isJsonParseError` checks `err.type === 'entity.parse.failed'`** rather than
  `instanceof SyntaxError` alone, so an unrelated `SyntaxError` from application code
  still becomes a 500, not a misleading 400.

## Complexity

- `create`/`get`/`update`/`delete`: O(1) on the Map.
- `list`: O(n log n) for the sort + O(n) filter/scan per call — fine for in-memory and
  honest about it. A real store pushes ordering, filtering, and keyset seeking into an
  index so the query is O(log n + limit).

## What interviewers probe next

- *"Make `list` not re-sort every call."* — Keep an index sorted by `(createdAt, id)`
  (e.g. a balanced tree / skip list), or delegate to the DB. The interface already
  hides this, so it's an implementation swap.
- *"Encode filters into the cursor?"* — You can base64 a `{ createdAt, id }` tuple so
  resumption survives row deletion and the cursor is self-describing; the tradeoff is a
  larger, tamper-worth-validating token.
- *"Why validate query strings with `z.coerce` instead of `parseInt`?"* — Coercion +
  `.int().min().max()` gives one uniform failure path (the same issues envelope) for
  `limit=abc`, `limit=0`, and `limit=101`, instead of scattered manual checks.
- *"Concurrency / lost updates on PATCH?"* — Add an `updatedAt`/version and support
  `If-Match`/optimistic concurrency; the in-memory repo would compare-and-swap on the
  version before writing.
