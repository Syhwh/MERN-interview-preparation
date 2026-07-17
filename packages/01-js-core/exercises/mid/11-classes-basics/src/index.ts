// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A bank account that keeps its balance in a private field and enforces
 * deposit/withdraw invariants. See README.md for the full contract.
 */
export class BankAccount {
  /** @param initial Starting balance; must be >= 0. */
  constructor(initial: number = 0) {
    void initial
    throw new Error('Not implemented')
  }

  /** Add a positive amount to the balance. Returns the new balance. */
  deposit(amount: number): number {
    void amount
    throw new Error('Not implemented')
  }

  /** Subtract a positive amount that does not exceed the balance. Returns the new balance. */
  withdraw(amount: number): number {
    void amount
    throw new Error('Not implemented')
  }

  /** The current balance. */
  get balance(): number {
    throw new Error('Not implemented')
  }

  /** Build an account from an integer number of cents. */
  static fromCents(cents: number): BankAccount {
    void cents
    throw new Error('Not implemented')
  }
}
