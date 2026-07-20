import { describe, expect, it } from 'vitest'
import { expectDeterministic } from '#test-helpers'
import {
  factorial,
  factorialTail,
  factorialTrampoline,
} from '../src/index.js'

const all = [factorial, factorialTail, factorialTrampoline]

// ---------------------------------------------------------------------------
// Layer 1 — Correctness: all three compute n! as an exact BigInt and agree.
// ---------------------------------------------------------------------------
describe('recursion-factorial — correctness', () => {
  it('factorial computes n! (several consecutive values)', () => {
    expect(factorial(2)).toBe(2n)
    expect(factorial(3)).toBe(6n)
    expect(factorial(5)).toBe(120n)
    expect(factorial(6)).toBe(720n)
    expect(factorial(10)).toBe(3628800n)
  })

  it('factorialTail computes n! (several consecutive values)', () => {
    expect(factorialTail(2)).toBe(2n)
    expect(factorialTail(3)).toBe(6n)
    expect(factorialTail(5)).toBe(120n)
    expect(factorialTail(10)).toBe(3628800n)
  })

  it('factorialTrampoline computes n! (several consecutive values)', () => {
    expect(factorialTrampoline(2)).toBe(2n)
    expect(factorialTrampoline(3)).toBe(6n)
    expect(factorialTrampoline(5)).toBe(120n)
    expect(factorialTrampoline(10)).toBe(3628800n)
  })

  it('all three agree with each other across a range', () => {
    for (const n of [0, 1, 2, 3, 4, 12, 25]) {
      const expected = factorial(n)
      expect(factorialTail(n)).toBe(expected)
      expect(factorialTrampoline(n)).toBe(expected)
    }
  })

  it('all three return a BigInt (not a Number)', () => {
    for (const fn of all) {
      expect(typeof fn(5)).toBe('bigint')
    }
  })

  it('stays exact past 20! (where a Number would round)', () => {
    // 21! exceeds Number.MAX_SAFE_INTEGER; BigInt keeps every digit.
    expect(factorial(21)).toBe(51090942171709440000n)
    expect(factorialTail(21)).toBe(51090942171709440000n)
    expect(factorialTrampoline(21)).toBe(51090942171709440000n)
  })
})

// ---------------------------------------------------------------------------
// Layer 2 — Base cases.
// ---------------------------------------------------------------------------
describe('recursion-factorial — base cases', () => {
  it('0! and 1! are 1n for all three', () => {
    for (const fn of all) {
      expect(fn(0)).toBe(1n)
      expect(fn(1)).toBe(1n)
    }
  })
})

// ---------------------------------------------------------------------------
// Layer 3 — Input validation: reject anything that is not a non-negative
// integer NUMBER with a RangeError, for all three.
// ---------------------------------------------------------------------------
describe('recursion-factorial — input validation', () => {
  it('rejects negatives with RangeError', () => {
    for (const fn of all) {
      expect(() => fn(-1)).toThrow(RangeError)
      expect(() => fn(-100)).toThrow(RangeError)
    }
  })

  it('rejects non-integers with RangeError', () => {
    for (const fn of all) {
      expect(() => fn(2.5)).toThrow(RangeError)
      expect(() => fn(0.1)).toThrow(RangeError)
      expect(() => fn(Number.POSITIVE_INFINITY)).toThrow(RangeError)
    }
  })

  it('rejects non-number inputs (NaN, string, null, undefined, bigint) with RangeError', () => {
    for (const fn of all) {
      expect(() => fn(Number.NaN)).toThrow(RangeError)
      expect(() => fn('5')).toThrow(RangeError)
      expect(() => fn(null)).toThrow(RangeError)
      expect(() => fn(undefined)).toThrow(RangeError)
      // A BigInt is not a `number` — the contract wants a non-negative integer number.
      expect(() => fn(5n)).toThrow(RangeError)
    }
  })
})

// ---------------------------------------------------------------------------
// Layer 6 — Stack safety (CI-safe large-input correctness). Only a trampoline
// (O(1) recursion depth) computes this without overflowing the call stack; the
// value is pinned by an exact fingerprint, no wall-clock budget.
// ---------------------------------------------------------------------------
describe('recursion-factorial — stack safety', () => {
  it('factorialTrampoline(50000) completes without a stack overflow and is exact', () => {
    const result = factorialTrampoline(50000)
    expect(typeof result).toBe('bigint')

    // 50000! ends in exactly 12499 trailing zeros (sum of floor(50000 / 5^k)),
    // so it is divisible by 10^12499 but not 10^12500 — an exact fingerprint.
    expect(result % 10n ** 12499n).toBe(0n)
    expect(result % 10n ** 12500n).not.toBe(0n)

    // Genuinely huge — not a truncated or overflowed value.
    expect(String(result).length).toBeGreaterThan(200000)
  })
})

// ---------------------------------------------------------------------------
// Layer 5 — Determinism: no leaked module-level state across calls.
// ---------------------------------------------------------------------------
describe('recursion-factorial — determinism', () => {
  it('each function is deterministic across repeated calls', () => {
    for (const fn of all) {
      expectDeterministic(fn, 12)
    }
  })
})
