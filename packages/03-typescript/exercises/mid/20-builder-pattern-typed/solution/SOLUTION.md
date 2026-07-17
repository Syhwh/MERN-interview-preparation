# Solution notes — Typed Builder Pattern

## Approach

State accumulates in four `#private` fields; the four mutating methods push/set into
them and `return this`, giving the fluent chain. `build()` then materialises a fresh
`Query`:

- `fields` and `filters` are **copied** (`[...]` and a per-element `{ ...f }`), so the
  returned query is a snapshot — mutating the builder later, or mutating the returned
  query, never crosses over.
- `orderBy` and `limit` are assigned **only when set**, so under
  `exactOptionalPropertyTypes` the keys are absent (not `undefined`) when unused —
  matching the optional `Query` shape exactly.

## Key decisions & tradeoffs

- **`return this` over `return QueryBuilder`**: returning the polymorphic `this` type
  means a subclass (`class PagedQueryBuilder extends QueryBuilder`) keeps its own type
  through the chain — a literal `QueryBuilder` return would erase the subclass.
- **Snapshot on `build()`**: the builder stays mutable and reusable, but each built
  query is frozen-in-time and independent. Copying costs O(n); the alternative
  (handing out live internal arrays) is a classic aliasing bug where two "queries"
  share state.
- **Conditional optional assignment**: `if (x !== undefined) query.x = x` is required
  by `exactOptionalPropertyTypes`; always assigning would put `undefined` on the key
  and both violate the type and change `'x' in query` semantics.
- **`unknown` for filter values**: a filter value can be anything; `unknown` keeps it
  honest without leaking `any`, forcing consumers to narrow before use.

## Complexity

- Each mutating method is O(1) amortised (array push). `build()` is O(n) in the number
  of fields + filters (the snapshot copy).

## What interviewers probe next

- *"Why `this` and not `QueryBuilder`?"* — Subclass-friendly fluent chains; the
  polymorphic `this` type carries the concrete subtype through every call.
- *"Is this really immutable?"* — The builder is mutable; the *built query* is an
  independent snapshot. For a fully immutable builder, each method would return a
  **new** builder with copied state (persistent-style) — more allocations, no shared
  mutation. Discuss the tradeoff.
- *"How would you make `build()` output type reflect the selected fields?"* — Thread a
  generic through `select` (a phantom tuple of field names) so `build()` returns a
  precisely-keyed type — the staff-level version of this exercise.
- *"Where would validation live?"* — In `build()` (e.g. reject `limit < 0`) or eagerly
  in each setter; eager fails fast, deferred lets you build then validate once.
