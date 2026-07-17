# Solution notes — Basic CRUD over a Collection

## Approach

Everything hangs off the boundary rule: `ObjectId` stops at this file.

1. **One storage type, one public type, one mapper.** `ItemDoc` (`_id: ObjectId`) is
   module-private; `toItem` destructures `_id` away and emits `id: string`. Every function
   that returns to a caller routes through it, so there is exactly one place the
   conversion can be wrong.
2. **Client-side `_id` on insert.** `insertItem` builds the full `ItemDoc` (including a
   fresh `new ObjectId()` and `createdAt`) before the write, so the return value needs no
   second round-trip. `createdAt` is stamped here, never read from the input.
3. **Invalid ids are misses, not errors.** `parseId` wraps `ObjectId.isValid` + the
   constructor; `findItemById`/`updateItem`/`deleteItem` treat a malformed id exactly like
   an absent one. A URL parameter should never be able to 500 a lookup endpoint.
4. **`updateItem` builds `$set` from present keys** and returns the post-image via
   `findOneAndUpdate({ returnDocument: 'after' })`. An empty patch short-circuits to a
   plain read because `{ $set: {} }` is a server error.
5. **`deleteItem` reports from `deletedCount`.** The truthiness of the result comes from
   the driver, not a pre-flight `findOne` — one round-trip, no race window.

## Key decisions & tradeoffs

- **`fields` built per-key instead of spreading the patch.** A spread would copy keys whose
  value is explicitly `undefined`, and `$set: { name: undefined }` writes `null` — "absent"
  and "undefined" must collapse to the same "don't touch" at this boundary.
- **Empty patch → read, not write.** "Nothing to change" is not an exceptional situation,
  and it keeps the return type honest (`Item | null` still distinguishes missing from
  present).
- **`findOneAndUpdate` over `updateOne` + re-read.** One round-trip returns the updated
  document atomically; a separate read could observe a concurrent write.

## Complexity

- `findItemById` / `updateItem` / `deleteItem`: O(log n) via the default `_id` index.
- `findAllItems`: O(n) full scan — fine for a small catalog; pagination and indexing are
  the subject of later exercises.
- `insertItem`: single O(log n) index insert.

## What interviewers probe next

- *"Why generate the `_id` in the client instead of reading it back?"* — `insertOne`
  returns only the `insertedId`; building the doc up front lets you return the full shape
  without a second query, and ObjectIds are safe to generate client-side (timestamp +
  machine + counter).
- *"What happens if two `deleteItem` calls race?"* — Exactly one sees `deletedCount: 1`;
  the other sees `0`. The boolean is derived from the server, so both callers get a correct
  answer without coordinating.
- *"How would you keep `updateItem` from letting a caller overwrite `createdAt`?"* — The
  `ItemPatch` type omits it, and `$set` is built from a fixed allow-list of keys, so an
  unexpected field in the patch object is simply ignored.
