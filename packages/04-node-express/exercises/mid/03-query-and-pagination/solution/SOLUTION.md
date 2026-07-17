# Solution notes — Query & Pagination

## Approach

The route is a pipeline: parse the query into typed values, filter, sort, slice, then
assemble the envelope. Each query parameter gets its own small parser
(`parsePage`, `parseLimit`, `parseSort`) so the intent of each is isolated and unit-
testable, and the route body reads like the steps of the pipeline.

Filtering runs before sorting and pagination, so `total` and `totalPages` describe the
*filtered* set — which is what a client paging through search results expects.

## Key decisions & tradeoffs

- **Coerce, don't reject.** The documented policy is that bad numeric input falls back
  to defaults (and `limit` clamps into `1..100`) rather than returning a 400. This makes
  the endpoint forgiving of hand-typed URLs and always renders *something*. The tradeoff:
  a client typo silently returns page 1 instead of an error. The senior REST exercise
  makes the opposite (equally valid) choice — 400 + issues — for an API where silent
  correction would hide bugs. The key is that the policy is uniform and the effective
  `page`/`limit` are echoed so the client can detect the correction.
- **Allow-list sortable fields.** `sort` is parsed against a fixed
  `['id','name','qty']` set with a type guard, never `item[userProvidedKey]`. That
  prevents sorting by (or reflecting) arbitrary attacker-controlled keys and keeps the
  comparator's field type honest.
- **Numeric vs lexical comparison.** The comparator checks `typeof` and subtracts for
  numbers, `localeCompare` for strings. Sorting `qty` lexically would put `10` before
  `9` — a classic bug.
- **Never mutate the input.** `Array.prototype.sort` sorts in place, so the code sorts a
  copy (`rows.slice().sort(...)`); `filter`/spread already return fresh arrays. A test
  asserts the injected array is untouched, because aliasing the caller's data is the
  kind of bug that only bites in production.
- **`totalPages` is 0 for an empty set**, not 1 — there are genuinely zero pages, and
  `ceil(0/limit)` is 0 anyway.

## Complexity

- Filter: O(n). Sort: O(n log n). Slice: O(limit). Overall O(n log n) per request,
  dominated by the sort — fine for an in-memory collection. A database would push all
  three into an indexed `WHERE … ORDER BY … LIMIT … OFFSET …`.

## What interviewers probe next

- *"Offset vs cursor pagination?"* — Offset (`page`/`limit`) is simple and supports
  random page access, but double-serves or skips rows when the underlying data changes
  between requests. Cursor/keyset pagination is stable under concurrent writes at the
  cost of random access (see the senior REST exercise).
- *"Why echo `page`/`limit` back?"* — So the client knows the *effective* values after
  coercion/clamping and can render controls truthfully.
- *"How would you add multi-field sort or filtering on `qty`?"* — Extend `parseSort` to a
  list of `field:dir` pairs and chain comparators; add range operators
  (`qtyMin`/`qtyMax`) parsed alongside `search`. Keep each concern in its own parser.
- *"Isn't O(n log n) per request wasteful?"* — For in-memory demo data, no. At scale you
  delegate ordering to an index so the DB returns just the page.
