import { describe, expect, it } from 'vitest'
import {
  InvalidIdError,
  add,
  format,
  money,
  multiply,
  orderId,
  unsafeOrderId,
  unsafeUserId,
  userId,
} from '#ex/senior/07-branded-types'

describe('branded-types — normal cases', () => {
  it('userId accepts valid ids and returns the underlying string', () => {
    expect(userId('u_abcdef12')).toBe('u_abcdef12')
    expect(userId('u_0123456789')).toBe('u_0123456789')
  })

  it('orderId accepts valid ids', () => {
    expect(orderId('o_abcdef12')).toBe('o_abcdef12')
  })

  it('unsafe constructors brand without validating and never throw', () => {
    expect(unsafeUserId('anything at all')).toBe('anything at all')
    expect(unsafeOrderId('')).toBe('')
  })

  it('money constructs an immutable-looking value', () => {
    expect(money(1050n, 'USD')).toEqual({ amountMinor: 1050n, currency: 'USD' })
  })

  it('add sums minor amounts of the same currency', () => {
    const total = add(money(1050n, 'USD'), money(295n, 'USD'))
    expect(total).toEqual({ amountMinor: 1345n, currency: 'USD' })
  })

  it('multiply scales the minor amount', () => {
    expect(multiply(money(1000n, 'USD'), 2).amountMinor).toBe(2000n)
    expect(multiply(money(1050n, 'USD'), 1.0825).amountMinor).toBe(1137n)
  })

  it('format renders USD with two minor digits', () => {
    expect(format(money(1137n, 'USD'), 'en-US')).toBe('$11.37')
    expect(format(money(0n, 'USD'), 'en-US')).toBe('$0.00')
    expect(format(money(-1050n, 'USD'), 'en-US')).toBe('-$10.50')
  })

  it('format renders JPY with zero minor digits', () => {
    expect(format(money(123456n, 'JPY'), 'en-US')).toBe('¥123,456')
  })
})

describe('branded-types — edge cases', () => {
  it('userId rejects empty, wrong-prefix, uppercase, and too-short ids', () => {
    for (const bad of ['', 'u_SHORT12', 'x_abcdef12', 'u_abc', 'u_abcdefg!']) {
      expect(() => userId(bad)).toThrow(InvalidIdError)
    }
  })

  it('InvalidIdError carries the offending value', () => {
    try {
      userId('nope')
      throw new Error('should have thrown')
    } catch (error) {
      expect(error).toBeInstanceOf(InvalidIdError)
      expect((error as InvalidIdError).value).toBe('nope')
      expect((error as InvalidIdError).message).toContain('nope')
    }
  })

  it('orderId rejects the u_ prefix (currencies of ids do not mix)', () => {
    expect(() => orderId('u_abcdef12')).toThrow(InvalidIdError)
  })

  it('rounds half-to-even on ties: 2.5 → 2, 3.5 → 4', () => {
    expect(multiply(money(5n, 'USD'), 0.5).amountMinor).toBe(2n) // 2.5 → 2 (even)
    expect(multiply(money(7n, 'USD'), 0.5).amountMinor).toBe(4n) // 3.5 → 4 (even)
    expect(multiply(money(3n, 'USD'), 0.5).amountMinor).toBe(2n) // 1.5 → 2 (even)
    expect(multiply(money(1n, 'USD'), 0.5).amountMinor).toBe(0n) // 0.5 → 0 (even)
    expect(multiply(money(9n, 'USD'), 0.5).amountMinor).toBe(4n) // 4.5 → 4 (even)
  })

  it('rounds non-ties normally', () => {
    expect(multiply(money(10n, 'USD'), 0.333).amountMinor).toBe(3n) // 3.33
    expect(multiply(money(10n, 'USD'), 0.267).amountMinor).toBe(3n) // 2.67
  })

  it('rounds symmetrically for negative amounts and factors', () => {
    expect(multiply(money(-5n, 'USD'), 0.5).amountMinor).toBe(-2n)
    expect(multiply(money(-7n, 'USD'), 0.5).amountMinor).toBe(-4n)
    expect(multiply(money(5n, 'USD'), -0.5).amountMinor).toBe(-2n)
  })

  it('handles scientific-notation factors exactly', () => {
    expect(multiply(money(100n, 'USD'), 1e-2).amountMinor).toBe(1n)
    expect(multiply(money(2n, 'USD'), 1.5e1).amountMinor).toBe(30n)
  })

  it('keeps huge amounts exact (bigint, no Number overflow)', () => {
    const huge = 9_007_199_254_740_993n // 2^53 + 1, unrepresentable as a Number
    expect(add(money(huge, 'USD'), money(0n, 'USD')).amountMinor).toBe(huge)
    expect(multiply(money(huge, 'USD'), 2).amountMinor).toBe(huge * 2n)
  })

  it('format keeps huge amounts exact', () => {
    expect(format(money(9_007_199_254_740_993n, 'USD'), 'en-US')).toBe(
      '$90,071,992,547,409.93',
    )
  })
})
