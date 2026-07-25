# Solution notes — Annotate the JavaScript

## Approach

- **`add`** — both parameters and the result are `number`. The body is `a + b`.
- **`formatUser`** — the parameter is an inline object type matching the value the
  caller passes: `{ name: string; age: number }`. A template literal builds the
  string.
- **`firstOrNull`** — the parameter is `number[]`; the return type is the union
  `number | null`. Destructuring `const [first] = items` yields `number | undefined`
  under `noUncheckedIndexedAccess`, and `first ?? null` maps the `undefined` case to
  `null` while leaving a present value (even `0`) untouched.

## Key decisions & tradeoffs

- **Explicit return types over inference.** Inference would work here, but writing
  the return type down is the whole point: it documents intent and turns an accidental
  shape change into a compile error at the function, not at some distant caller.
- **`first ?? null`, not `first || null`.** `||` would turn a present `0` into `null`;
  `??` only fires on `null`/`undefined`, so the falsy-but-present element survives.
- **`unknown` is a placeholder, not a type answer.** Leaving a parameter as `unknown`
  compiles but forces a narrowing before you can use the value — that is the tool for
  genuinely-unknown input, not for a value whose shape you already know.

## Complexity

- All three are O(1).

## What interviewers probe next

- *"Why annotate the return type when TypeScript can infer it?"* — Inference reports
  the type you happened to write; an explicit annotation asserts the type you meant,
  so a body that drifts (returning `undefined`, say) fails at the function itself.
- *"What's the difference between `unknown` and `any` here?"* — `any` disables
  checking and would silently pass the type tests' `not.toBeAny()` guard; `unknown`
  keeps checking on but demands a narrowing before use. Neither is the right type for
  values whose shape is known.
- *"Why `number | null` rather than `number | undefined`?"* — It's a contract choice;
  the README pins `null` for "no element". The point is that the union makes the
  empty-array outcome part of the type, so callers must handle it.
