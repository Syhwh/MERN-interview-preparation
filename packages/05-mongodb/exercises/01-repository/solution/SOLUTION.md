# Solution notes — Typed Repository over MongoDB

## Approach

The repository is a boundary, and everything follows from that:

1. **One storage type, one public type, one mapper.** `UserDoc` (`_id: ObjectId`) is
   module-private; `toUser`/`toSummary` destructure `_id` away and emit `id: string`.
   No caller can ever receive — or be asked for — an `ObjectId`. Ids are generated
   client-side in `create` so the insert needs no follow-up read.

2. **Invalid ids are misses, not errors.** `parseId` wraps `ObjectId.isValid` + the
   constructor; `findById`/`update`/`remove` treat a malformed id exactly like an
   absent one. A URL parameter should never be able to 500 a lookup endpoint.

3. **Case-insensitive email via collation** (`{ locale: 'en', strength: 2 }`). The same
   collation constant backs the unique index, `findByEmail`, and every bulk-upsert
   filter — collation only kicks in when the query repeats it, so it lives in exactly
   one place. Duplicates surface as server error 11000, which `create`/`update`
   translate into `DuplicateEmailError` with the original error as `cause`.

4. **`list` excludes `bio` at the wire** with `.project({ bio: 0 })`, and 'newest' sorts
   by `{ createdAt: -1, _id: -1 }` — the `_id` tie-break keeps pagination stable when
   two users are created within the same millisecond.

5. **`bulkUpsertByEmail` is one `bulkWrite`** of `updateOne + upsert` ops. `$set` carries
   the mutable fields; `$setOnInsert` carries `createdAt` (so updates never reset it);
   `email` itself is derived from the filter's equality condition on insert — putting it
   in `$setOnInsert` too would be a server-side path conflict.

## Key decisions & tradeoffs

- **Collation index vs normalized shadow field**: collation preserves the user's
  original casing and needs no extra field, but every email query must pass the
  collation or it silently becomes case-sensitive (and unindexed). A `emailLower`
  shadow field is more foolproof for a large team; here the collation stays contained
  because the repo owns every query. That containment *is* the argument for the
  repository pattern.
- **Detect duplicates by error code, not pre-flight `findOne`**: a check-then-insert
  is racy under concurrency; the unique index is the only authority. Code `11000` is a
  stable public contract; matching on the message string is not.
- **Empty patch short-circuits to a read** — `{ $set: {} }` is a server error, and
  "nothing to change" is not an exceptional situation.
- **`fields` built per-key instead of spreading the patch**: a spread would copy keys
  whose value is explicitly `undefined`, and `$set: { name: undefined }` would write
  `null` — "absent" and "undefined" must mean the same thing at this boundary.

## Complexity

- `findById` / `findByEmail`: O(log n) via `_id` / the collated email index.
- `list`: O(matching docs) scan bounded by `limit`; without a supporting index the
  filter+sort is a collection scan — acceptable here, and exercise 03 makes indexing
  the whole point.
- `bulkUpsertByEmail`: one round-trip, N index lookups server-side.

## What interviewers probe next

- *"Why not store the email lowercased and call it a day?"* — Valid alternative; you
  lose display casing (or store it twice). The real answer is: pick one strategy and
  make it impossible to bypass — which the repo does by owning all queries.
- *"What breaks with `skip` for deep pagination?"* — `skip` walks and discards
  O(skip) documents. Range-based cursors (`createdAt`/`_id` `$lt` the last-seen key,
  reusing the same tie-break) keep page N as cheap as page 1.
- *"Is `bulkWrite ordered: true` right?"* — Ordered stops at the first error, which
  matches all-or-nothing-ish expectations here; `ordered: false` is faster and applies
  independent ops even when one fails — a legitimate choice if callers get per-item
  results back.
- *"`create` then a unique-violation retry — is the doc partially written?"* — No:
  a single `insertOne` is atomic per document; 11000 means nothing was stored.
