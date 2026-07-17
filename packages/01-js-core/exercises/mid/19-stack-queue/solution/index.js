/**
 * A LIFO stack. See README.md for the full contract.
 * @template T
 */
export class Stack {
  /** @type {T[]} */
  #items = []

  /** @param {T} value */
  push(value) {
    this.#items.push(value)
  }

  /** @returns {T | undefined} */
  pop() {
    return this.#items.pop()
  }

  /** @returns {T | undefined} */
  peek() {
    return this.#items[this.#items.length - 1]
  }

  /** @returns {boolean} */
  isEmpty() {
    return this.#items.length === 0
  }

  /** @returns {number} */
  get size() {
    return this.#items.length
  }
}

/**
 * A FIFO queue with amortized-O(1) dequeue via two stacks (inbox/outbox).
 * See README.md for the full contract.
 * @template T
 */
export class Queue {
  /** New arrivals are pushed here. @type {T[]} */
  #inbox = []
  /** Departures are popped from here (reversed order). @type {T[]} */
  #outbox = []

  /** @param {T} value */
  enqueue(value) {
    this.#inbox.push(value)
  }

  /**
   * Move inbox → outbox only when outbox drains. Each element is moved at most
   * once, so N dequeues cost O(N) total → O(1) amortized per call.
   */
  #transfer() {
    if (this.#outbox.length === 0) {
      while (this.#inbox.length > 0) {
        this.#outbox.push(this.#inbox.pop())
      }
    }
  }

  /** @returns {T | undefined} */
  dequeue() {
    this.#transfer()
    return this.#outbox.pop()
  }

  /** @returns {T | undefined} */
  peek() {
    this.#transfer()
    return this.#outbox[this.#outbox.length - 1]
  }

  /** @returns {boolean} */
  isEmpty() {
    return this.size === 0
  }

  /** @returns {number} */
  get size() {
    return this.#inbox.length + this.#outbox.length
  }
}

/**
 * A LIFO stack that also reports its minimum in O(1) via a parallel min stack.
 * See README.md for the full contract.
 * @template {number} T
 */
export class MinStack {
  /** @type {T[]} */
  #items = []
  /** #mins[i] is the minimum of items[0..i]. @type {T[]} */
  #mins = []

  /** @param {T} value */
  push(value) {
    this.#items.push(value)
    const currentMin = this.#mins.length === 0 ? value : this.#mins[this.#mins.length - 1]
    // Store the running minimum alongside each element — duplicates handled for free.
    this.#mins.push(value < currentMin ? value : currentMin)
  }

  /** @returns {T | undefined} */
  pop() {
    this.#mins.pop()
    return this.#items.pop()
  }

  /** @returns {T | undefined} */
  peek() {
    return this.#items[this.#items.length - 1]
  }

  /** @returns {T | undefined} */
  getMin() {
    return this.#mins[this.#mins.length - 1]
  }

  /** @returns {number} */
  get size() {
    return this.#items.length
  }
}
