# Solution notes — Primitives and Inference

## Approach

- **`asConst`** — `<const T>(value: T): T`, body `return value`. The `const`
  modifier is the entire lesson: it makes structural literals infer as if the
  caller wrote `as const`, so object properties remain narrow and readonly and
  array literals become readonly tuples. Primitive identity calls already retain
  literal types with an ordinary generic.
- **`describe`** — parameter typed `string | number | boolean`, narrowed with
  `typeof`. After the `string` and `number` branches, the remaining type is
  `boolean`, so the final `return` needs no further check.
- **`pluralize`** — `string` and `number` parameters; a ternary inside a template
  literal appends `s` for every count except `1`.

## Key decisions & tradeoffs

- **`const` type parameter over `as const` at the call site.** Both preserve the
  structural literal, but the `const` parameter bakes the behaviour into the
  function so every caller benefits without repeating `as const` — and the exercise
  bans assertions.
- **Reaching `boolean` by elimination in `describe`.** Once `string` and `number`
  are ruled out, the compiler already knows `x` is `boolean`; adding a third
  `typeof` check would be dead code.
- **`count === 1` as the only singular case.** English pluralises `0` items
  ("0 cats"), so the test is "exactly one", not "truthy".

## Complexity

- All three are O(1).

## What interviewers probe next

- *"What's the difference between the type `string` and the type `'dark'`?"* —
  `'dark'` is a literal type: the set of exactly one string. `string` is every
  string. `const` inference gives you the narrow one; `let`/widening gives the wide
  one.
- *"When would you *not* want `<const T>`?"* — When callers benefit from widening —
  e.g. a value they intend to mutate or reassign — forcing literal/`readonly`
  inference can be surprising. It shines for config-like, read-only data.
- *"Why does `describe` compile without a check before the last `return`?"* — The
  parameter is a closed union of three primitives; narrowing away two leaves exactly
  `boolean`, which the compiler tracks through the `if` chain.
