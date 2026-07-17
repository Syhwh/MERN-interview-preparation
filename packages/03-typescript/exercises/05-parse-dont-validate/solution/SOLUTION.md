# Solution notes — Parse, Don't Validate

## Approach

The design decision everything else falls out of: **schemas carry their output type
structurally**. `Schema<T>` has one method, `parse(input: unknown): Result<T>`, so
`T` is recoverable by plain inference:

```ts
type Infer<S> = S extends Schema<infer T> ? T : never
```

That makes `Infer` a one-liner — deliberately. The real type-level work lives in
`object`'s **return type**, because that is where "optional schema" must become
"optional property":

1. `optional()` returns `OptionalSchema<T>`, which is `Schema<T | undefined>` plus a
   `readonly optional: true` marker. The marker does double duty: the *type level*
   uses it to split keys, the *runtime* uses the same property to allow absent keys.
   One source of truth for both worlds.
2. `ObjectOutput<S>` maps the shape twice with key remapping (`as`): keys whose
   schema extends `OptionalSchema<unknown>` land in a second mapped type with the
   `?` modifier and `Exclude<Infer<S[K]>, undefined>` on the value side. Under
   `exactOptionalPropertyTypes` that produces `age?: number` — not
   `age: number | undefined` — which is what the type tests pin down.
3. A `Simplify` wrapper (`{ [K in keyof T]: T[K] } & {}`) flattens the intersection
   into one object type so `Infer` results compare cleanly and read cleanly in hovers.

At runtime, error aggregation is compositional: each combinator recurses through
`schema.parse` and only **prefixes paths at its own layer** (`[key, ...issue.path]`,
`[index, ...issue.path]`). No mutable path accumulator is threaded through the tree —
each issue owns a fresh array, so deep paths like `['users', 2, 'email']` compose
for free and callers can't corrupt sibling issues.

`object` only copies keys that exist in the shape (unknown keys stripped), skips
writing optional keys whose parsed value is `undefined` (so the runtime value
actually inhabits the `key?: T` type), and uses `Object.hasOwn` so inherited
properties don't satisfy required keys.

## Key decisions & tradeoffs

- **`Result` over exceptions**: parse failure is an expected outcome, not an
  exceptional one, and a thrown error could only carry one issue idiomatically.
  The union forces callers to handle failure at the type level — the whole point
  of "parse, don't validate".
- **Marker property vs. wrapper class for `optional`**: a property (`optional: true`)
  is detectable both by a conditional type and by a runtime type guard with zero
  duplication. A class would work too but adds nothing here.
- **One cast at the `object` boundary** (`output as ObjectOutput<S>`): the compiler
  cannot verify a `Record<string, unknown>` built key-by-key against a mapped type.
  The cast is confined to the single line where the runtime invariant ("we wrote
  exactly the parsed shape keys") is established — everything outside stays cast-free.
- **`union` returns the first hit and concatenates all variants' issues on total
  failure**: predictable ordering, no scoring heuristics. Zod-style "best match"
  reporting is a UX refinement, not a correctness requirement.
- **Messages are human-oriented, paths are the contract**: tests pin paths exactly
  and only require messages to be non-empty, leaving wording free to improve.

## Complexity

- `parse` visits each input node reachable from the shape once: O(size of schema ×
  matching input). Issue-path prefixing copies a path per issue per layer — O(depth)
  per issue, negligible against I/O-boundary payloads.
- Type-level: `ObjectOutput` is two homomorphic mapped types per object schema —
  no recursive type instantiation beyond input depth, so it scales to real DTOs.

## What interviewers probe next

- *"Why does `Infer<OptionalSchema<string>>` give `string | undefined` but the
  object property is `age?: number`?"* — Standalone, an optional schema legitimately
  parses `undefined` to `undefined`. Inside an object, optionality belongs to the
  *property*, so `ObjectOutput` strips `undefined` and adds the `?` modifier instead.
- *"How would you add `.refine(predicate, message)` or transforms?"* — Wrap the
  inner schema: parse, then run the predicate on the ok branch (path `[]`, prefixed
  by parents automatically). Transforms make `Schema<In, Out>` two-parameter — that's
  exactly zod's `ZodType<Output, Def, Input>` shape.
- *"What breaks if `object` used `key in record` instead of `Object.hasOwn`?"* —
  Inherited properties (`constructor`, polluted prototypes) would satisfy required
  keys with garbage values; `hasOwn` keeps the trust boundary honest.
- *"Why collect issues instead of failing fast?"* — The consumer is usually a human
  fixing a payload or a form; one-error-at-a-time round-trips are hostile. Fail-fast
  is only a win when parsing cost dominates, and then it should be an explicit mode.
