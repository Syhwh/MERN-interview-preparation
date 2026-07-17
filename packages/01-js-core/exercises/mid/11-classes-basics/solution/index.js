/**
 * A bank account that keeps its balance in a private field and enforces
 * deposit/withdraw invariants. See README.md for the full contract.
 */
export class BankAccount {
  /** @type {number} */
  #balance

  /**
   * @param {number} [initial] - Starting balance; must be >= 0.
   */
  constructor(initial = 0) {
    if (!(initial >= 0)) {
      throw new RangeError('initial balance must be a non-negative number')
    }
    this.#balance = initial
  }

  /**
   * Add a positive amount to the balance.
   * @param {number} amount
   * @returns {number} the new balance
   */
  deposit(amount) {
    // `> 0` rejects 0, negatives, and NaN in one check.
    if (!(amount > 0)) {
      throw new RangeError('deposit amount must be a positive number')
    }
    this.#balance += amount
    return this.#balance
  }

  /**
   * Subtract a positive amount that does not exceed the balance.
   * @param {number} amount
   * @returns {number} the new balance
   */
  withdraw(amount) {
    if (!(amount > 0)) {
      throw new RangeError('withdraw amount must be a positive number')
    }
    // Validate before mutating so a rejected withdraw leaves the balance intact.
    if (amount > this.#balance) {
      throw new RangeError('insufficient funds')
    }
    this.#balance -= amount
    return this.#balance
  }

  /** @returns {number} the current balance */
  get balance() {
    return this.#balance
  }

  /**
   * Build an account from an integer number of cents.
   * @param {number} cents
   * @returns {BankAccount}
   */
  static fromCents(cents) {
    return new BankAccount(cents / 100)
  }
}
