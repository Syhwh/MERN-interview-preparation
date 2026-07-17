# Solution notes — Utility Types

## Approach

Every type here is a small conditional pipeline with the same skeleton: peel off the
cases that must not be recursed into (primitives → functions/`Date`/`Map`/`Set`),
then let a **homomorphic mapped type** do the real work. Homomorphic maps
(`{ [K in keyof T] ... }` over a bare `T`) are the load-bearing trick: they preserve
`?`/`readonly` modifiers, and TypeScript special-cases them over arrays and tuples —
mapping `readonly [K in keyof T]` over `E[]` yields `readonly E[]` and over `[A, B]`
yields `readonly [A, B]`, no separate tuple machinery needed.

- **`DeepPartial`** needs *two* mapped branches because the `?` modifier must apply to
  object properties but **not** to array/tuple elements (`{ [I in keyof T]?: ... }`
  over a tuple would make elements optional and over an array would union `undefined`
  in). So: arrays/tuples get the modifier-free map, plain objects get the `?` map.
- **`DeepReadonly`** collapses to a single branch — `readonly` is wanted on all three
  container kinds, and the homomorphic map distributes it correctly to each.
- **`OptionalKeys`/`RequiredKeys`** probe the modifier itself with
  `{} extends Pick<T, K>`: an empty object satisfies `{ k?: V }` but never `{ k: V }`,
  even when `V` includes `undefined`. The `-?` on the probing map matters — without it
  the indexed access `[keyof T]` would union `undefined` into the result for optional
  source keys.
- **`RequireAtLeastOne`** distributes over the candidate keys and unions the results:
  `{ [P in K]-?: Required<Pick<T, P>> & Partial<Pick<T, Exclude<K, P>>> }[K]` reads as
  "for some P in K: P required, the other candidates optional". `Omit<T, K>` carries
  the untouched remainder.
- **`Exact` + `exact()`** — `Exact<T, Shape>` checks assignability *and*
  `Exclude<keyof T, keyof Shape> extends never` (no excess keys). A type alias alone
  can't reject anything at an assignment site, so the runtime `exact()` supplies a
  generic boundary: `T` is inferred from the argument, and intersecting the parameter
  with `Exact<T, Shape>` collapses it to `never` exactly when there are excess keys.

## Key decisions & tradeoffs

- **`(...args: never[]) => unknown` for "any callable"** — `never` params make every
  function assignable (contravariance), `unknown` return accepts every result, and no
  `any` leaks. `Function` would also match but drags in its unsound call signature.
- **Checking `ReadonlyMap`/`ReadonlySet`** covers `Map`/`Set` too (they extend the
  readonly interfaces) — two branches instead of four.
- **Branch order is a correctness feature**: `Date` and functions are objects, so the
  untouched check must precede the object map, and `Primitive` must be peeled first so
  `string` doesn't get probed for `keyof`.
- **`DeepPartial` distributes over unions** (naked `T` in the conditional). That's the
  behavior you want for `{ a: X | Y }` fields; noted because distribution surprises
  people when `T` is itself a union at the top level.
- **`exact()` is curried** (`exact<Shape>()` returns the checker) because TypeScript
  has no partial type-argument inference: `Shape` must be explicit while `T` must be
  inferred, and that requires two call boundaries.

## Complexity

Compile-time only. The one scaling concern is `RequireAtLeastOne`: it expands to a
union of |K| intersections, so keep `K` to a handful of keys — fine for its intended
"at least one contact channel"-style use.

## What interviewers probe next

- *"Why is `undefined extends T[K]` the wrong optionality probe?"* — Under
  `exactOptionalPropertyTypes`, `{ raw: string | undefined }` is required-but-nullable,
  which is a different contract from `{ raw?: string }`. The value-type probe conflates
  them; `{} extends Pick<T, K>` reads the modifier.
- *"Why doesn't `Exact` work as a plain annotation?"* — Excess property checking only
  fires on fresh literals, and a conditional alias is resolved before any value exists.
  Rejection needs inference at a call boundary, hence the identity function.
- *"What does `DeepPartial<T>` do when `T` is `unknown` or a union?"* — `unknown` falls
  through the conditionals to the object map and becomes `{}`-ish; unions distribute.
  Both are worth documenting (or guarding) in a real library.
- *"How would `DeepReadonly` handle cycles, e.g. a tree node type?"* — Recursive type
  aliases are lazy, so self-referential object types work; it's only infinite *expansion*
  (e.g. through generics that grow) that errors.
