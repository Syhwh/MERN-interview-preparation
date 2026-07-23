# 07 — Branded Types

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: nominal typing, smart constructors, `NoInfer`, bigint money, half-even rounding, `Intl`

## Statement

TypeScript is structural: a `UserId` that is "just a string" is interchangeable with
every other string, so `deleteUser(orderId)` compiles happily and ships a bug.
**Branded types** bolt nominal typing on top of structural types — a `UserId` is a
`string` the compiler refuses to accept where a raw `string` (or an `OrderId`) is
expected, unless it went through a **smart constructor** that validated it.

You are building the branding toolkit plus a small `Money` type that uses the same
technique to make **currency mismatches a compile error** and to do arithmetic on
integer minor units (cents) instead of lossy floats.

## Requirements

### Branding

1. `type Brand<T, B extends string>` — a `T` tagged with a phantom brand `B` such
   that two brands over the same base type are mutually unassignable.
2. `UserId = Brand<string, 'UserId'>`, `OrderId = Brand<string, 'OrderId'>`.
3. `userId(raw: string): UserId` — validates `/^u_[a-z0-9]{8,}$/`; on failure
   throws `InvalidIdError` (an exported `Error` subclass) whose message includes the
   **offending value** and which exposes it as a `.value` property.
4. `orderId(raw: string): OrderId` — same, prefix `o_`.
5. `unsafeUserId(raw: string): UserId` / `unsafeOrderId(raw: string): OrderId` —
   escape hatches that brand **without** validation, for values already known-good
   (e.g. rows read back from your own database). Document when that's legitimate.

### Money

6. `type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY'`;
   `type Money<C extends Currency> = { readonly amountMinor: bigint; readonly currency: C }`.
7. `money(amountMinor: bigint, currency: C): Money<C>`.
8. `add<C>(a: Money<C>, b: Money<C>): Money<C>` — **adding two different currencies
   must be a compile error** (not a runtime check). `Money<'USD'>` in → `Money<'USD'>` out.
9. `multiply(m: Money<C>, factor: number): Money<C>` — multiplies the minor amount
   by `factor` and **rounds half-to-even** (banker's rounding) to a whole minor unit.
10. `format(m: Money<C>, locale: string): string` — renders via `Intl.NumberFormat`
    with the correct currency and the currency's own minor-unit scale (USD has 2,
    JPY has 0), exactly, with no float precision loss.

## Edge cases you must handle

- `userId('')`, `userId('u_SHORT')` (uppercase), `userId('x_abcdef12')` (wrong prefix),
  `userId('u_abc')` (too short) → all throw `InvalidIdError` carrying the bad value
- `unsafe*` never throws, even on garbage input (that's the contract)
- Half-even ties: `5c × 0.5 = 2.5c → 2`, `7c × 0.5 = 3.5c → 4` (ties go to even),
  and non-ties round normally
- Negative amounts and negative factors round correctly (symmetry around zero)
- Large amounts that overflow `Number` must stay exact (`amountMinor` is `bigint`)
- JPY (0 minor digits) formats with no decimal places; USD with two

## Constraints

- No external libraries. `Intl` and `bigint` only.
- Strict TS: no `any`, no `@ts-ignore`. The brand must not leak a real runtime
  `__brand` property — branding is a **compile-time** fiction (the value at runtime
  is exactly the underlying `string`/object).
- Money arithmetic must be exact — no `Number(amountMinor)` in the arithmetic path.

## Example

```ts
const u = userId('u_abcdef12')   // UserId
deleteOrder(u)                   // ✗ compile error: UserId is not an OrderId

const price = money(1050n, 'USD')            // $10.50
const withTax = multiply(price, 1.0825)      // 1136.625 → rounds to 1137n
format(withTax, 'en-US')                     // "$11.37"

add(price, money(500n, 'EUR'))               // ✗ compile error: currency mismatch
```

## What a senior answer looks like

- Brand carried by a phantom, `readonly` tag that exists only in the type world —
  the smart constructor is the *only* way in, `unsafe*` the documented exception
- `add` blocks cross-currency at compile time via `NoInfer` on the second parameter
  (or an equivalent), so `C` is pinned by the first argument — not a runtime `if`
- Rounding done in **exact integer/bigint arithmetic**: `factor` decomposed to a
  rational, multiplied into the bigint, then divided with explicit ties-to-even —
  no IEEE-754 in the money path
- `InvalidIdError` is a real `Error` subclass with `.value` and `cause`-friendly
  shape, not a bare `throw`
- `format` derives the minor-unit digit count from `Intl` itself and builds the
  decimal string from the bigint, so huge amounts never lose precision

## Run

- `pnpm vitest run packages/03-typescript/exercises/senior/07-branded-types` — your
  implementation (`test/branded-types.test.ts` runs the runtime suite;
  `test/branded-types.test-d.ts` typechecks the nominal guarantees).
- Tests import from `#ex/07-branded-types` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/senior/07-branded-types`
  verifies the reference.
