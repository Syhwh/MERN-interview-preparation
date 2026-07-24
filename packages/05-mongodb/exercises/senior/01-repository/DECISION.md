# Decision record — senior/01 Typed Repository

> **Required.** This exercise hands you a real design choice (requirement 3 / 7 / 8) and
> the suite grades only the *outcome* — case-insensitive lookup and uniqueness. Both
> mechanisms below pass every test, so this file is where the choice is actually defended.

## The choice
Case-insensitive email — for `findByEmail`, the unique index behind `create`/`update`, and
`bulkUpsertByEmail`'s keying — can be enforced two ways:

- **Case-insensitive collation** (`{ locale: 'en', strength: 2 }`): store the email exactly
  as given; a single collated unique index enforces uniqueness *and* serves lookups. Every
  email query must carry the same collation.
- **Normalized shadow field**: store the original `email` for display plus a derived
  `emailLower` (or `emailNormalized`); put the plain unique index on the shadow field and
  query `{ emailLower: input.toLowerCase() }`.

## What each optimizes for
**Collation** optimizes for *single source of truth*: one field, one index, no derived
value that can drift out of sync with its source. Uniqueness and lookup ride the same
index, and the stored casing is the user's own. The costs: every email query — find,
`findOneAndUpdate`, the `bulkWrite` upsert filter — must repeat the collation, and a
forgotten collation silently degrades to a case-*sensitive* index scan (or a full scan),
so the correctness lives in remembering to attach it everywhere (which is why the reference
pins it to one `EMAIL_COLLATION` constant). Collation-keyed indexes also can't be used by
queries that don't specify the matching collation.

**Shadow field** optimizes for *plain, explicit queries*: a normal `{ emailLower: x }`
equality on an ordinary unique index — no per-query collation to forget, and the index is
usable by any query. The costs: you now maintain a derived field on every write path
(`create`, `update`, and every `$setOnInsert`/`$set` in the bulk upsert), the normalization
rule (lowercasing, and whether to also trim/Unicode-fold) lives in application code and
must be applied *identically* everywhere or two "equal" emails slip past the unique index,
and you carry two fields per document.

## Your choice and why
<Pick one and name the constraint that drove it — e.g. "one index, never let two email
representations disagree" (collation) vs "no invisible per-query collation to forget"
(shadow field). State where the case-normalization correctness lives in your choice and how
you keep it from drifting.>

## What would change your mind
<What flips this? A team that keeps writing collation-less email queries? A need for
accent/Unicode folding beyond `strength: 2`? A move to a datastore without collation
support? A reporting path that must hit the email index without knowing the collation?>

## What breaks first
<Under what conditions does your choice fail, and how would you notice — a duplicate email
sneaking in because one write path forgot the collation / forgot to set the shadow field?
a case-sensitive scan showing up in an `explain()` you didn't expect?>
