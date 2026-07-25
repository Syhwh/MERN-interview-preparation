# Solution notes — Equality and Coercion

## Approach

- `areSame` → `a === b || (a !== a && b !== b)`: strict equality handles everything except
  `NaN`; the second clause is `true` only when both operands are `NaN` (the sole value not
  equal to itself). This is exactly **SameValueZero** — the equality used by `includes`,
  `Map`, and `Set`. It treats `+0` and `-0` as equal because `===` does.
- `isBlank` → `x == null` catches `null`/`undefined`; `typeof x === 'string' && x.trim() ===
  ''` catches empty and whitespace-only strings; everything else returns `false`.
- `strictVsLoose` → `{ loose: a == b, strict: a === b }`: the two operators reported side by
  side.

## Key decisions

- **SameValueZero, not `Object.is`.** `Object.is` (SameValue) is almost identical but
  distinguishes `+0` from `-0` (`Object.is(0, -0)` is `false`). The contract here wants
  `+0 === -0` to be same, which is SameValueZero — hence the hand-written form rather than
  `Object.is`. Worth naming the distinction out loud in an interview.
- **`x == null` is the one sanctioned use of `==`.** It is the compact, idiomatic test for
  "nullish" — `null` or `undefined` and nothing else. Everywhere else the exercise avoids
  loose equality precisely because its coercion is what causes bugs.
- **Falsy ≠ blank.** `0`, `false`, and `NaN` are falsy but are real values, so `isBlank`
  cannot be `!x`. Only nullish values and whitespace-empty strings count as blank — the
  distinction that keeps a "0"-quantity or a `false` flag from being silently discarded.
- **`strictVsLoose` is deliberately trivial.** Its worth is pedagogical: it forces the
  learner to run `==` and `===` on the same pair and watch them diverge on `1`/`'1'` and
  `null`/`undefined`.

## Complexity

All three are O(1).

## What interviewers probe next

- *"`areSame` vs `Object.is` vs `===`?"* — `===` fails on `NaN`; `Object.is` (SameValue)
  fixes `NaN` but splits `±0`; SameValueZero fixes `NaN` and unifies `±0`. Pick per the
  collection semantics you need.
- *"What does `==` actually do for `1 == '1'`?"* — The abstract-equality algorithm coerces
  the string to a number, then compares; `null == undefined` is a special-cased `true` with
  no coercion of anything else.
- *"When is truthiness the right check anyway?"* — When you genuinely mean "present and
  non-empty and non-zero" — e.g. `if (items.length)`. The bug is using it as a stand-in for
  "is this field filled in", where `0` and `false` are legitimate answers.
