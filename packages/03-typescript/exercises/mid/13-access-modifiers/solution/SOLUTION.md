# Solution notes — Access Modifiers

## Approach

`Temperature` stores exactly one thing — the Celsius reading — captured as a
`private readonly` **parameter property** so the declaration and initialisation
happen in the constructor signature. Everything else is derived:

- `celsius`/`fahrenheit`/`kelvin` are getters over that single field.
- `toFahrenheit` is `private`: an internal conversion detail no caller or subclass
  should reach.
- `roundTo` is `protected`: a formatting helper `LabeledTemperature` genuinely needs.
- `withDelta` and `fromFahrenheit` never mutate — they build new instances, so the
  value type is immutable and safe to alias.

`LabeledTemperature` adds a `protected readonly label` (again a parameter property)
and formats itself through the inherited `roundTo`, demonstrating that `protected`
crosses the subclass boundary while `private` does not.

## Key decisions & tradeoffs

- **Parameter property over an explicit field**: less boilerplate and a single
  source of truth. `readonly` makes the immutability a compiler guarantee, not a
  convention.
- **`private` vs `protected`**: the distinction is intentional. `toFahrenheit`
  encodes the private conversion; `roundTo` is shared downward. Making everything
  `protected` would over-expose; making `roundTo` private would force the subclass
  to re-implement rounding.
- **Immutability via new instances**: `withDelta` returning a new `Temperature`
  keeps instances shareable and reasoning local — no aliasing surprises. The cost is
  an allocation per "change", which is negligible for a value object.
- **Getters, not public fields**: derived values stay in sync with the one stored
  reading; there is no way to set `fahrenheit` into an inconsistent state.

## Complexity

- Every operation is O(1).

## What interviewers probe next

- *"TypeScript `private` vs `#private`?"* — `private` is compile-time only (erased,
  still reachable via bracket access at runtime); `#name` is a real runtime-private
  field. Here the visibility contract is what's tested, so `private` is fine; reach
  for `#` when you need hard runtime encapsulation.
- *"Why parameter properties?"* — They collapse declare + assign; the tradeoff is
  they can hide a wide constructor if overused.
- *"How would you guard against `NaN`/absolute-zero violations?"* — Validate in the
  constructor (throw below −273.15°C) or in a `static of` factory; discuss where
  validation belongs for a value type.
