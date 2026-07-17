/**
 * Branded types — nominal typing, smart constructors, and exact Money.
 * See README.md for the full contract.
 */

/**
 * A `T` tagged with a compile-time-only phantom brand `B`. Two brands over the
 * same base type are mutually unassignable. Nothing exists at runtime.
 */
export type Brand<T, B extends string> = T & { readonly __brand: B }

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

const USER_ID = /^u_[a-z0-9]{8,}$/
const ORDER_ID = /^o_[a-z0-9]{8,}$/

export function userId(raw: string): UserId {
  if (!USER_ID.test(raw)) throw new InvalidIdError('UserId', raw)
  // The regex is the only gate; the brand is a compile-time fiction, so this
  // cast is where the runtime string officially becomes a UserId.
  return raw as UserId
}

export function orderId(raw: string): OrderId {
  if (!ORDER_ID.test(raw)) throw new InvalidIdError('OrderId', raw)
  return raw as OrderId
}

/**
 * Escape hatch: brand without validation. Legitimate only for values already
 * proven valid — e.g. ids read back from your own database, where re-validating
 * every row is wasted work. Never use it on data from a trust boundary.
 */
export function unsafeUserId(raw: string): UserId {
  return raw as UserId
}

export function unsafeOrderId(raw: string): OrderId {
  return raw as OrderId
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
  return { amountMinor, currency }
}

export function add<C extends Currency>(
  a: Money<C>,
  b: Money<NoInfer<C>>,
): Money<C> {
  return { amountMinor: a.amountMinor + b.amountMinor, currency: a.currency }
}

/**
 * Decompose a finite JS number into an exact rational `num / den` with bigint
 * parts, so the multiplication path never touches IEEE-754.
 */
function toRational(x: number): { num: bigint; den: bigint } {
  if (!Number.isFinite(x)) throw new RangeError(`factor must be finite: ${x}`)
  let s = x.toString()

  // Expand scientific notation (e.g. "1e-7", "1.5e3") into a plain decimal.
  const eIndex = s.search(/[eE]/)
  if (eIndex !== -1) {
    const mantissa = s.slice(0, eIndex)
    const exp = Number(s.slice(eIndex + 1))
    const negMantissa = mantissa.startsWith('-')
    const digits = mantissa.replace('-', '')
    const [ip, fp = ''] = digits.split('.')
    const combined = (ip ?? '') + fp
    const pointPos = (ip ?? '').length + exp // new decimal-point position
    let out: string
    if (pointPos <= 0) {
      out = '0.' + '0'.repeat(-pointPos) + combined
    } else if (pointPos >= combined.length) {
      out = combined + '0'.repeat(pointPos - combined.length)
    } else {
      out = combined.slice(0, pointPos) + '.' + combined.slice(pointPos)
    }
    s = (negMantissa ? '-' : '') + out
  }

  const negative = s.startsWith('-')
  const [intPart = '', fracPart = ''] = s.replace('-', '').split('.')
  const den = 10n ** BigInt(fracPart.length)
  let num = BigInt((intPart || '0') + fracPart)
  if (negative) num = -num
  return { num, den }
}

/** Divide `num / den` to the nearest integer, ties to even (banker's rounding). */
function divRoundHalfEven(num: bigint, den: bigint): bigint {
  const negative = num < 0n !== den < 0n
  const a = num < 0n ? -num : num
  const b = den < 0n ? -den : den
  const q = a / b
  const twiceRem = (a % b) * 2n
  let rounded = q
  if (twiceRem > b || (twiceRem === b && q % 2n === 1n)) rounded += 1n
  return negative ? -rounded : rounded
}

export function multiply<C extends Currency>(
  m: Money<C>,
  factor: number,
): Money<C> {
  const { num, den } = toRational(factor)
  const scaledMinor = divRoundHalfEven(m.amountMinor * num, den)
  return { amountMinor: scaledMinor, currency: m.currency }
}

/** Build the exact decimal string for a bigint minor amount at `digits` scale. */
function minorToDecimalString(amountMinor: bigint, digits: number): string {
  const sign = amountMinor < 0n ? '-' : ''
  const abs = (amountMinor < 0n ? -amountMinor : amountMinor).toString()
  if (digits === 0) return sign + abs
  const padded = abs.padStart(digits + 1, '0')
  const cut = padded.length - digits
  return `${sign}${padded.slice(0, cut)}.${padded.slice(cut)}`
}

export function format<C extends Currency>(m: Money<C>, locale: string): string {
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: m.currency,
  })
  // Ask Intl for the currency's own minor-unit scale (USD → 2, JPY → 0).
  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2
  // Pass the exact decimal string so large bigints never lose precision.
  // `format` types its string overload as `StringNumericLiteral`; our builder
  // always produces a valid numeric literal, so this boundary cast is sound.
  const decimal = minorToDecimalString(m.amountMinor, digits) as `${number}`
  return formatter.format(decimal)
}
