# Solution notes — Query Operators

## Approach

Each function is one filter document plus a deterministic sort. The interesting decisions
are in the operators, not the plumbing.

1. **Range** — `{ price: { $gte: min, $lte: max } }`. Combining both bounds in one field
   sub-document is inclusive on both ends, which is what a price slider expects.
2. **Tags** — `{ tags: { $in: values } }`. `$in` against an array field matches when *any*
   element overlaps the list, so it doubles as "has any of these tags". `$in: []` matches
   nothing by definition, so the empty case needs no branch.
3. **Name search** — `{ name: { $regex: escapeRegex(term), $options: 'i' } }`. The term is
   user input, so it is escaped to a literal before it reaches the engine. `$options: 'i'`
   does the case-folding server-side.
4. **Deals shelf** — `{ $or: [{ onSale: true }, { premium: true }] }`. A plain `$or` of two
   equality checks; union semantics fall out of it.
5. **Generic query** — `find()` then conditionally chain `.sort()`, `.skip()`, `.limit()`.
   Only the provided stages are attached, and `skip` precedes `limit` so pagination is
   consistent.

## Key decisions & tradeoffs

- **Escaping the search term is the whole point of the search function.** `'2.0'` typed by
  a user should find the literal string `2.0`, not the regex `2`-any-`0` (which also
  matches `2A0`). Unescaped input is also a correctness *and* a stability bug: `'('` is an
  invalid pattern and throws. One `escapeRegex` helper closes both.
- **`$regex` vs a text index.** For substring/`contains` matching, `$regex` is the right
  tool; a `$text` index tokenizes on word boundaries and can't do infix matches. The
  tradeoff is that an unanchored regex can't use a btree index — fine at this scale, and
  indexing is the subject of exercise 05.
- **Every list sorts explicitly.** MongoDB returns documents in natural (storage) order
  otherwise, which is *usually* insertion order but is not guaranteed — relying on it is a
  latent flaky test. Sorting by `_id` is cheap (it's always indexed) and deterministic.
- **`$in: []` left as-is.** Special-casing the empty array would just re-implement the
  operator's own semantics.

## Complexity

- All queries are collection scans at this size. With supporting indexes: range and `$in`
  use a btree; an unanchored `$regex` cannot and stays O(n) on the matched field.
- `queryProducts` with `skip` walks and discards O(skip) documents server-side — fine for
  shallow pages, a known cost for deep ones.

## What interviewers probe next

- *"Why escape the regex instead of anchoring it?"* — Anchoring (`^term$`) changes the
  semantics to exact-match; escaping keeps substring search while neutralizing
  metacharacters. Different goals.
- *"When would `$in` be wrong for tags?"* — If you needed products carrying *all* of the
  tags, that's `$all`, not `$in`. `$in` is "any of".
- *"How would you make `searchByName` fast?"* — A case-insensitive anchored prefix search
  (`^term`) can use a collated index; true infix search needs a dedicated engine (Atlas
  Search / a trigram index). `$regex` alone won't scale.
