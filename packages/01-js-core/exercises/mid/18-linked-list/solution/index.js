/**
 * @template T
 * @typedef {{ value: T, next: Node<T> | null }} Node
 */

/**
 * A singly linked list with O(1) push/unshift/shift/size.
 * See README.md for the full contract.
 * @template T
 */
export class LinkedList {
  /** @type {Node<T> | null} */
  #head = null
  /** @type {Node<T> | null} */
  #tail = null
  #size = 0

  /**
   * Append a value to the tail.
   * @param {T} value
   * @returns {number} the new size
   */
  push(value) {
    const node = { value, next: null }
    if (this.#tail) {
      this.#tail.next = node
    } else {
      this.#head = node
    }
    this.#tail = node
    return ++this.#size
  }

  /**
   * Remove and return the tail value.
   * @returns {T | undefined}
   */
  pop() {
    if (!this.#head) return undefined
    // Single element: clear both ends.
    if (this.#head === this.#tail) {
      const value = this.#head.value
      this.#head = this.#tail = null
      this.#size = 0
      return value
    }
    // Singly linked: walk to the node before the tail — O(n).
    let prev = this.#head
    while (prev.next !== this.#tail) {
      prev = prev.next
    }
    const value = this.#tail.value
    prev.next = null
    this.#tail = prev
    this.#size--
    return value
  }

  /**
   * Prepend a value to the head.
   * @param {T} value
   * @returns {number} the new size
   */
  unshift(value) {
    const node = { value, next: this.#head }
    this.#head = node
    if (!this.#tail) this.#tail = node
    return ++this.#size
  }

  /**
   * Remove and return the head value.
   * @returns {T | undefined}
   */
  shift() {
    if (!this.#head) return undefined
    const value = this.#head.value
    this.#head = this.#head.next
    if (!this.#head) this.#tail = null
    this.#size--
    return value
  }

  /**
   * Value at index `i` (0-based), or undefined if out of range.
   * @param {number} i
   * @returns {T | undefined}
   */
  get(i) {
    if (!Number.isInteger(i) || i < 0 || i >= this.#size) return undefined
    let node = this.#head
    for (let k = 0; k < i; k++) node = node.next
    return node.value
  }

  /**
   * Values head-to-tail as an array.
   * @returns {T[]}
   */
  toArray() {
    return [...this]
  }

  /**
   * Reverse the list in place.
   * @returns {this}
   */
  reverse() {
    let prev = null
    let curr = this.#head
    this.#tail = this.#head
    while (curr) {
      const next = curr.next
      curr.next = prev
      prev = curr
      curr = next
    }
    this.#head = prev
    return this
  }

  /** @returns {number} */
  get size() {
    return this.#size
  }

  *[Symbol.iterator]() {
    let node = this.#head
    while (node) {
      yield node.value
      node = node.next
    }
  }
}
