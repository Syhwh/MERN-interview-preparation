// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A bank account that keeps its balance in a private field and enforces
 * deposit/withdraw invariants. See README.md for the full contract.
 */
export class BankAccount {
  /**
   * @param {number} [initial] - Starting balance; must be >= 0.
   */
  constructor(initial = 0) {
    throw new Error('Not implemented')
  }

  /**
   * Add a positive amount to the balance.
   * @param {number} amount
   * @returns {number} the new balance
   */
  deposit(amount) {
    throw new Error('Not implemented')
  }

  /**
   * Subtract a positive amount that does not exceed the balance.
   * @param {number} amount
   * @returns {number} the new balance
   */
  withdraw(amount) {
    throw new Error('Not implemented')
  }

  /** @returns {number} the current balance */
  get balance() {
    throw new Error('Not implemented')
  }

  /**
   * Build an account from an integer number of cents.
   * @param {number} cents
   * @returns {BankAccount}
   */
  static fromCents(cents) {
    throw new Error('Not implemented')
  }
}
