import { describe, expect, it } from 'vitest'
import { expectDeterministic } from '#test-helpers'
import { BankAccount } from '../src/index.js'

describe('BankAccount', () => {
  describe('construction — correctness', () => {
    it('starts with the given initial balance (default 0)', () => {
      expect(new BankAccount().balance).toBe(0)
      expect(new BankAccount(100).balance).toBe(100)
      expect(new BankAccount(10.5).balance).toBe(10.5)
    })
    it('fromCents builds an account from an integer cent amount', () => {
      expect(BankAccount.fromCents(1050).balance).toBe(10.5)
      expect(BankAccount.fromCents(0).balance).toBe(0)
      expect(BankAccount.fromCents(1).balance).toBe(0.01)
      expect(BankAccount.fromCents(1050)).toBeInstanceOf(BankAccount)
    })
  })

  describe('deposit & withdraw — correctness', () => {
    it('deposit increases the balance and returns it', () => {
      const acc = new BankAccount(100)
      expect(acc.deposit(50)).toBe(150)
      expect(acc.balance).toBe(150)
    })
    it('withdraw decreases the balance and returns it', () => {
      const acc = new BankAccount(100)
      expect(acc.withdraw(30)).toBe(70)
      expect(acc.balance).toBe(70)
    })
    it('supports a sequence of deposits and withdrawals', () => {
      const acc = new BankAccount()
      acc.deposit(200)
      acc.withdraw(50)
      acc.deposit(25)
      expect(acc.balance).toBe(175)
    })
    it('allows withdrawing the full balance down to zero (boundary)', () => {
      const acc = new BankAccount(100)
      expect(acc.withdraw(100)).toBe(0)
      expect(acc.balance).toBe(0)
    })
  })

  describe('input validation', () => {
    it('rejects a negative initial balance with a RangeError', () => {
      expect(() => new BankAccount(-1)).toThrow(RangeError)
    })
    it('rejects a NaN initial balance with a RangeError', () => {
      expect(() => new BankAccount(Number.NaN)).toThrow(RangeError)
    })
    it('rejects zero and negative deposits, leaving the balance untouched', () => {
      const acc = new BankAccount(100)
      expect(() => acc.deposit(0)).toThrow(RangeError)
      expect(() => acc.deposit(-5)).toThrow(RangeError)
      expect(acc.balance).toBe(100)
    })
    it('rejects zero and negative withdrawals, leaving the balance untouched', () => {
      const acc = new BankAccount(100)
      expect(() => acc.withdraw(0)).toThrow(RangeError)
      expect(() => acc.withdraw(-5)).toThrow(RangeError)
      expect(acc.balance).toBe(100)
    })
    it('rejects NaN amounts', () => {
      const acc = new BankAccount(100)
      expect(() => acc.deposit(Number.NaN)).toThrow(RangeError)
      expect(() => acc.withdraw(Number.NaN)).toThrow(RangeError)
      expect(acc.balance).toBe(100)
    })
    it('fromCents propagates the RangeError for a negative cent amount', () => {
      expect(() => BankAccount.fromCents(-100)).toThrow(RangeError)
    })
  })

  describe('invariants — validate before mutating', () => {
    it('rejects an overdraft and leaves the balance unchanged', () => {
      const acc = new BankAccount(100)
      expect(() => acc.withdraw(101)).toThrow(RangeError)
      expect(acc.balance).toBe(100)
    })
    it('a rejected withdraw does not leave the balance dirty for later ops', () => {
      const acc = new BankAccount(100)
      expect(() => acc.withdraw(500)).toThrow(RangeError)
      expect(acc.withdraw(40)).toBe(60)
    })
  })

  describe('encapsulation — the balance is genuinely private', () => {
    it('exposes no own enumerable/named properties', () => {
      const acc = new BankAccount(100)
      expect(Object.keys(acc)).toEqual([])
      expect(Object.getOwnPropertyNames(acc)).toEqual([])
    })
    it('does not leak through spread or JSON serialization', () => {
      const acc = new BankAccount(100)
      expect({ ...acc }).toEqual({})
      expect(JSON.stringify(acc)).toBe('{}')
      expect(acc.balance).toBe(100)
    })
    it('exposes a read-only balance (no working setter)', () => {
      const acc = new BankAccount(100)
      // Assigning to a getter-only accessor is a no-op or throws in strict mode;
      // either way the real balance is untouched.
      try {
        acc.balance = 5000
      } catch {
        // strict-mode TypeError is acceptable
      }
      expect(acc.balance).toBe(100)
    })
  })

  describe('quality — independent instances / no shared state', () => {
    it('keeps each account isolated from the others', () => {
      const a = new BankAccount(100)
      const b = new BankAccount(100)
      a.deposit(50)
      a.withdraw(20)
      expect(a.balance).toBe(130)
      expect(b.balance).toBe(100) // unaffected by operations on `a`
    })
    it('fromCents is deterministic across repeated calls', () => {
      expectDeterministic((cents) => BankAccount.fromCents(cents).balance, 1050)
    })
  })
})
