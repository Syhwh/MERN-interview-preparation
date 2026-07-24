/**
 * Branded types — nominal typing, smart constructors, and exact Money.
 * See README.md for the full contract.
 */

/**
 * TODO: make `Brand<T, B>` nominal — a `T` tagged with a compile-time-only brand
 * `B`, such that two brands over the same base type (`UserId` vs `OrderId`) are
 * mutually unassignable, yet nothing exists at runtime. The placeholder below is
 * a plain alias (no nominal typing) so the file compiles; the type-level tests
 * fail until you make it truly nominal.
 */
export type Brand<T, B extends string> = T // TODO: make this nominal

export type UserId = Brand<string, 'UserId'>
export type OrderId = Brand<string, 'OrderId'>

/** Thrown by the validating smart constructors; carries the offending value. */
export class InvalidIdError extends Error {
  readonly value: string
  constructor(kind: string, value: string) {
    super(`Invalid ${kind}: ${JSON.stringify(value)}`)
    this.name = 'InvalidIdError'
    this.value = value
  }
}

/** Validates `/^u_[a-z0-9]{8,}$/`, throwing `InvalidIdError` on failure. */
export function userId(raw: string): UserId {
  throw new Error('Not implemented')
}

/** Validates `/^o_[a-z0-9]{8,}$/`, throwing `InvalidIdError` on failure. */
export function orderId(raw: string): OrderId {
  throw new Error('Not implemented')
}

/** Escape hatch: brand without validation (for already-trusted values). */
export function unsafeUserId(raw: string): UserId {
  throw new Error('Not implemented')
}

/** Escape hatch: brand without validation (for already-trusted values). */
export function unsafeOrderId(raw: string): OrderId {
  throw new Error('Not implemented')
}

export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY'

export type Money<C extends Currency> = {
  readonly amountMinor: bigint
  readonly currency: C
}

export function money<C extends Currency>(
  amountMinor: bigint,
  currency: C,
): Money<C> {
  throw new Error('Not implemented')
}

/**
 * Adds two amounts of the SAME currency. Mixing currencies — `add(usd, eur)` —
 * must be a COMPILE error, not a runtime check.
 *
 * TODO: the signature below infers `C` from BOTH arguments, so a mismatched pair
 * widens `C` instead of erroring. Constrain the second parameter so only the
 * first argument drives inference (the type-level test pins this).
 */
export function add<C extends Currency>(
  a: Money<C>,
  b: Money<C>,
): Money<C> {
  throw new Error('Not implemented')
}

/** Multiplies the minor amount by `factor`, rounding half-to-even. */
export function multiply<C extends Currency>(
  m: Money<C>,
  factor: number,
): Money<C> {
  throw new Error('Not implemented')
}

/** Formats via `Intl.NumberFormat` with the currency's minor-unit scale. */
export function format<C extends Currency>(m: Money<C>, locale: string): string {
  throw new Error('Not implemented')
}
