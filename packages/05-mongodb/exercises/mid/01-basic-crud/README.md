# 01 — Basic CRUD over a Collection

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: insertOne, findOne, find, findOneAndUpdate, deleteOne, ObjectId boundaries

## Statement

You're writing the data-access functions for an `items` catalog. The stored document
looks like:

```ts
{ _id: ObjectId, name: string, price: number, tags: string[], createdAt: Date }
```

The functions receive a connected `Db` — they never open or close connections. The one
rule that runs through all of them: an `ObjectId` must never leak to a caller. The public
type is `Item`, identical to the stored document except `_id: ObjectId` becomes
`id: string`, and the mapping happens once, at the boundary.

Implement the five functions below over the `items` collection.

## Requirements

1. `insertItem(db, input)` — inserts the item with a **repo-assigned `createdAt`** (the
   caller supplies only `name`, `price`, `tags`) and returns the full `Item` with a string
   `id`. No `_id` on the returned object.
2. `findItemById(db, id)` — returns the `Item` or `null`. An **invalid ObjectId string
   returns `null`, never throws** — a malformed id is a lookup miss, not a crash.
3. `findAllItems(db)` — returns every item as `Item[]` (empty array when none).
4. `updateItem(db, id, patch)` — updates **only the fields present** in the patch and
   returns the updated `Item`. Returns
   `null` when the id is missing or invalid. An **empty patch returns the document
   unchanged**.
5. `deleteItem(db, id)` — returns `true` if a document was deleted, `false` otherwise
   (including invalid ids and a second delete of the same id).

## Edge cases you must handle

- `findItemById` / `updateItem` with an invalid ObjectId string (`'not-an-id'`, 24
  non-hex chars) → `null`
- A valid-but-absent id → `null`
- `findAllItems` on an empty collection → `[]`
- `updateItem` with an empty patch → current document, no write error
- `deleteItem` called twice on the same id → `true` then `false`
- `deleteItem` with an invalid id → `false`

## Constraints

- Strict TypeScript; no `any`, no non-null assertions to silence the compiler.
- The functions receive a connected `Db` — no connection management in `src/`.
- `ObjectId` never appears in the public API surface (parameter or return types).
- The `_id → id` conversion lives in exactly one mapper.

## Example

```ts
const item = await insertItem(db, { name: 'Widget', price: 9.99, tags: ['hardware'] })
item.id            // '665f1c...' (string — no ObjectId in sight)
item.createdAt     // Date, set by the repo

await findItemById(db, item.id)      // → item
await findItemById(db, 'not-an-id')  // → null (no throw)
await updateItem(db, item.id, { price: 12.5 })  // → { ...item, price: 12.5 }
await deleteItem(db, item.id)        // → true
await deleteItem(db, item.id)        // → false
```

## Run

- `pnpm vitest run packages/05-mongodb/exercises/mid/01-basic-crud` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/mid/01-basic-crud` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give it
  a couple of minutes; subsequent runs reuse the cache.
