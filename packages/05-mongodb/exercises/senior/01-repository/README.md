# 01 — Typed Repository over MongoDB

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: repository pattern, ObjectId boundaries, unique indexes, error translation, projections, bulkWrite

## Statement

Every service in your codebase talks to the `users` collection directly, and the damage
shows: `ObjectId` instances leak into JSON responses, a typo'd filter returns everything,
and duplicate-email bugs surface as raw `MongoServerError: E11000` five layers up the
stack. You're building the repository that ends this — a small, fully typed data-access
layer that owns the collection and never lets driver types escape.

Implement `createUserRepo(db: Db)` over a `users` collection whose stored documents look
like:

```ts
{ _id: ObjectId, email: string, name: string, age: number,
  tags: string[], bio: string, createdAt: Date }
```

The repository's **public** type is `User` — identical, except `_id: ObjectId` becomes
`id: string`. The mapping happens once, at the repo boundary; callers never see an
`ObjectId`, and the repo never trusts a caller-supplied `createdAt`.

## Requirements

1. `create(input)` — inserts the user with a repo-assigned `createdAt` (the caller cannot
   supply one) and returns the full `User` with a string `id`.
2. `findById(id: string)` — returns the `User` or `null`. An **invalid ObjectId string
   returns `null`, never throws** — malformed ids are a lookup miss, not a crash.
3. `findByEmail(email)` — **case-insensitive** match. Use a case-insensitive collation or
   a normalized shadow field — your choice, but be ready to justify it.
4. `list({ filter?, sort?, limit?, skip? })` — returns `UserSummary[]` (a `User` without
   `bio`). The heavy `bio` field must be excluded **by a projection** — the document must
   never cross the wire, not get deleted in JS.
   - `filter.tag` — users whose `tags` contain the value; `filter.minAge` — `age >=`.
   - `sort: 'newest'` (default) — newest first with a **deterministic tie-break** for
     equal timestamps; `sort: 'name'` — name ascending.
   - `limit` / `skip` for pagination.
5. `update(id, patch)` — `$set`s **only the fields present** in the patch (an `undefined`
   value means "don't touch"), returns the updated `User` via
   `findOneAndUpdate` + `returnDocument: 'after'`, or `null` when the id is missing or
   invalid. An empty patch returns the document unchanged.
6. `remove(id)` — `true` if a document was deleted, `false` otherwise (including invalid
   ids).
7. `bulkUpsertByEmail(users)` — a **single `bulkWrite`** of upserts keyed by email
   (case-insensitive, same semantics as `findByEmail`). Existing users are updated,
   missing ones inserted with a fresh `createdAt`. Returns
   `{ upserted, modified }` counts. An empty input returns `{ upserted: 0, modified: 0 }`
   without touching the database.
8. `ensureIndexes()` — creates the unique email index that backs requirement 9. Must be
   idempotent.
9. **Error translation**: a duplicate email (MongoDB error code 11000) in `create` or
   `update` must surface as your exported `DuplicateEmailError` — carrying the offending
   `email` and the original error as `cause` — never as a raw `MongoServerError`.

## Edge cases you must handle

- `findById` / `update` / `remove` with an invalid ObjectId string (`'not-an-id'`,
  24 non-hex chars) → `null` / `null` / `false`
- A valid-but-absent ObjectId → `null` (distinct from the invalid case only in code path)
- `list` results never contain `bio` — or `_id`
- Duplicate email that differs only in casing → still `DuplicateEmailError`
- `update` that would steal another user's email → `DuplicateEmailError`
- `update` with an empty patch → current document, no write error
- `bulkUpsertByEmail` matching an existing user by a differently-cased email → update,
  not insert
- `bulkUpsertByEmail([])` → zero counts, no round-trip

## Constraints

- Strict TypeScript; no `any`, no non-null assertions to silence the compiler.
- The repo receives a connected `Db` — no connection management in `src/`.
- `ObjectId` never appears in the public API surface (parameter or return types).
- `list` must exclude `bio` via a MongoDB projection, not post-processing.
- `bulkUpsertByEmail` is one `bulkWrite` call — not N `updateOne`s.

## Example

```ts
const repo = createUserRepo(db)
await repo.ensureIndexes()

const ada = await repo.create({
  email: 'ada@example.com', name: 'Ada Lovelace', age: 36,
  tags: ['math'], bio: 'Wrote the first published algorithm.',
})
ada.id            // '665f1c...' (string — no ObjectId in sight)

await repo.findByEmail('ADA@EXAMPLE.COM')   // → ada
await repo.findById('not-an-id')            // → null (no throw)
await repo.create({ ...input, email: 'Ada@example.com' })
// → throws DuplicateEmailError (cause: MongoServerError 11000)
```

## What a senior answer looks like

- One `toUser` mapper at the boundary — `_id → id` conversion lives in exactly one place,
  and the internal `UserDoc` type never appears in an exported signature
- `ObjectId.isValid` guard turns malformed ids into misses instead of 500s
- A deliberate case-insensitivity strategy: collation index (preserves original casing,
  needs the collation on every query) vs normalized field (simple queries, loses input
  casing) — and the same strategy applied consistently to the unique index, `findByEmail`,
  and the bulk upsert filters
- Duplicate detection by **error code** (11000), re-thrown as a typed error with `cause`
  — not string-matching the message, not a pre-flight `findOne` (racy)
- `update` builds the `$set` from present fields only, and short-circuits an empty patch
  (an empty `$set` is a server error)
- `sort: 'newest'` tie-breaks on `_id` so pagination is stable when timestamps collide

## Run

- `pnpm vitest run packages/05-mongodb/exercises/senior/01-repository` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/senior/01-repository` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give
  it a couple of minutes; subsequent runs reuse the cache.
