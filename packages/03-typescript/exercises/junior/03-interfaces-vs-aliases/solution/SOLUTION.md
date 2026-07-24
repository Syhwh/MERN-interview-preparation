# Solution notes — Interfaces vs. Aliases

## Approach

- **`Circle` / `Rectangle`** are `interface`s: each is a named object shape with a
  literal `kind` discriminant and its own numeric fields.
- **`Shape`** is a `type` alias, `Circle | Rectangle`. A union is not an object
  shape, so `interface` cannot express it — this is the dividing line between the two
  constructs.
- **`area`** checks `shape.kind`. In the `'circle'` branch `shape` is a `Circle`; the
  fall-through leaves `Rectangle`, so both branches read their fields with no cast.

## Key decisions & tradeoffs

- **`interface` for the members, `type` for the set.** Interfaces read as intent for
  object shapes and can be `implement`ed by a class later (which mid/11 does); the
  union genuinely *cannot* be an interface, so the alias is not a style choice there.
- **Discriminate on `kind`, not on field presence.** A literal discriminant is what
  the compiler narrows on and is robust to shapes that happen to share fields; poking
  at `('radius' in shape)` works but scales badly and reads as a hack.
- **Narrowing over casting.** After `shape.kind === 'circle'` the type *is* `Circle`;
  an `as Circle` would add nothing and would silence the compiler if the model later
  changed.

## Complexity

- `area` is O(1).

## What interviewers probe next

- *"When would you pick `interface` over `type`, and vice versa?"* — `interface` for
  extendable/implementable object shapes (declaration merging, `extends`, `implements`);
  `type` for unions, intersections, tuples, mapped/conditional types, and primitive
  aliases. For a plain object shape they are largely interchangeable.
- *"How would you make `area` exhaustive if a third shape were added?"* — Replace the
  final `return` with a `switch` and an `assertNever(shape)` default (mid/02), so a new
  member without a case becomes a compile error.
- *"Why does the `kind` field need a *literal* type?"* — `kind: string` could not
  discriminate; the compiler needs the distinct literal values `'circle'`/`'rectangle'`
  to narrow the union to a single member.
