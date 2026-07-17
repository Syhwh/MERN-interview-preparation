import { describe, expect, it } from 'vitest'
import { BankAccount } from '../src/index.js'

describe('BankAccount — normal cases', () => {
  it('starts with the given initial balance (default 0)', () => {
    expect(new BankAccount().balance).toBe(0)
    expect(new BankAccount(100).balance).toBe(100)
  })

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

  it('fromCents builds an account from an integer cent amount', () => {
    expect(BankAccount.fromCents(1050).balance).toBe(10.5)
    expect(BankAccount.fromCents(0).balance).toBe(0)
    expect(BankAccount.fromCents(1050)).toBeInstanceOf(BankAccount)
  })
})

describe('BankAccount — edge cases', () => {
  it('rejects a negative initial balance', () => {
    expect(() => new BankAccount(-1)).toThrow(RangeError)
  })

  it('rejects zero and negative deposits', () => {
    const acc = new BankAccount(100)
    expect(() => acc.deposit(0)).toThrow(RangeError)
    expect(() => acc.deposit(-5)).toThrow(RangeError)
    expect(acc.balance).toBe(100)
  })

  it('rejects zero and negative withdrawals', () => {
    const acc = new BankAccount(100)
    expect(() => acc.withdraw(0)).toThrow(RangeError)
    expect(() => acc.withdraw(-5)).toThrow(RangeError)
    expect(acc.balance).toBe(100)
  })

  it('rejects NaN amounts', () => {
    const acc = new BankAccount(100)
    expect(() => acc.deposit(NaN)).toThrow(RangeError)
    expect(() => acc.withdraw(NaN)).toThrow(RangeError)
    expect(acc.balance).toBe(100)
  })

  it('rejects an overdraft and leaves the balance unchanged', () => {
    const acc = new BankAccount(100)
    expect(() => acc.withdraw(101)).toThrow(RangeError)
    expect(acc.balance).toBe(100)
  })

  it('allows withdrawing the full balance down to zero', () => {
    const acc = new BankAccount(100)
    expect(acc.withdraw(100)).toBe(0)
    expect(acc.balance).toBe(0)
  })

  it('keeps the balance genuinely private', () => {
    const acc = new BankAccount(100)
    expect(Object.keys(acc)).toEqual([])
    expect(Object.getOwnPropertyNames(acc)).toEqual([])
    expect(JSON.stringify(acc)).toBe('{}')
    expect(acc.balance).toBe(100)
  })

  it('does not expose a balance setter', () => {
    const acc = new BankAccount(100)
    // Assigning to a getter-only accessor is a no-op (or throws in strict mode);
    // either way the real balance is untouched.
    try {
      acc.balance = 5000
    } catch {
      // strict-mode TypeError is acceptable
    }
    expect(acc.balance).toBe(100)
  })
})
