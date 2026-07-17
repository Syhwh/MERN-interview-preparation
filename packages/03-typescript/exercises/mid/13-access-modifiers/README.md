# 13 — Access Modifiers

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: parameter properties, private/protected, getters, immutability, subclassing

## Statement

Build an immutable `Temperature` value type. The Celsius reading is captured with a
**constructor parameter property** (`private readonly`), conversions are exposed as
**getters**, one conversion helper is `private`, and a `protected` helper is reused
by a subclass. Mutation is not allowed — "changing" a temperature returns a new
instance.

The signal is disciplined use of TypeScript's access modifiers to build a small,
leak-proof value object: nothing public that shouldn't be, no mutable state.

```ts
const t = new Temperature(25)
t.celsius     // 25
t.fahrenheit  // 77
t.withDelta(5).celsius // 30  (t is unchanged)
```

## Requirements

1. `class Temperature` with a **constructor parameter property**
   `private readonly celsiusValue: number` — no separate field declaration.
2. Getters `celsius`, `fahrenheit` (`c*9/5 + 32`), and `kelvin` (`c + 273.15`).
3. A `private` method `toFahrenheit(c)` used by the `fahrenheit` getter.
4. `withDelta(deltaC): Temperature` — returns a **new** instance; never mutates.
5. `static fromFahrenheit(f): Temperature`.
6. A `protected roundTo(value, digits)` helper.
7. `class LabeledTemperature extends Temperature` with a `protected readonly label`
   parameter property and `describe(): string` returning `` `${label}: ${°C}°C` ``
   with the Celsius value rounded to **one** decimal place via `roundTo`.

## Edge cases you must handle

- `withDelta` returns a new instance; the original's `celsius` is unchanged.
- `withDelta` calls chain (`.withDelta(10).withDelta(-4)`).
- `-40°C` equals `-40°F` (the crossover point).
- `describe` rounds to one decimal (`19.96 → 20`, `19.94 → 19.9`).
- A `LabeledTemperature` is `instanceof Temperature` and inherits the conversions.

## Constraints

- No external libraries. Strict TS: no `any`, no `@ts-ignore`.
- The Celsius value must be a `private readonly` **parameter property** — not a
  hand-declared field assigned in the body.
- No public mutable state; the type is immutable.

## Example

```ts
Temperature.fromFahrenheit(212).celsius // 100
new LabeledTemperature(220.04, 'Oven').describe() // 'Oven: 220°C'
```

## What a strong answer looks like

- The constructor parameter property does double duty — declares *and* initialises
  the private field in one place.
- Getters expose derived values; the only stored state is the Celsius reading.
- `private` vs `protected` is chosen deliberately: `toFahrenheit` is an internal
  detail (private), `roundTo` is a reusable helper the subclass needs (protected).
- Immutability is structural: `withDelta` and `fromFahrenheit` construct new
  instances rather than mutating, so instances are safe to share.

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/13-access-modifiers` — your
  implementation (`.test.ts` is behavioural; `.test-d.ts` checks visibility).
- Tests import from `#ex/mid/13-access-modifiers` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/13-access-modifiers`
  verifies the reference.
