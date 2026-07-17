// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A singly linked list with O(1) push/unshift/shift/size.
 * See README.md for the full contract.
 * @template T
 */
export class LinkedList {
  /**
   * Append a value to the tail.
   * @param {T} value
   * @returns {number} the new size
   */
  push(value) {
    throw new Error('Not implemented')
  }

  /**
   * Remove and return the tail value.
   * @returns {T | undefined}
   */
  pop() {
    throw new Error('Not implemented')
  }

  /**
   * Prepend a value to the head.
   * @param {T} value
   * @returns {number} the new size
   */
  unshift(value) {
    throw new Error('Not implemented')
  }

  /**
   * Remove and return the head value.
   * @returns {T | undefined}
   */
  shift() {
    throw new Error('Not implemented')
  }

  /**
   * Value at index `i` (0-based), or undefined if out of range.
   * @param {number} i
   * @returns {T | undefined}
   */
  get(i) {
    throw new Error('Not implemented')
  }

  /**
   * Values head-to-tail as an array.
   * @returns {T[]}
   */
  toArray() {
    throw new Error('Not implemented')
  }

  /**
   * Reverse the list in place.
   * @returns {this}
   */
  reverse() {
    throw new Error('Not implemented')
  }

  /** @returns {number} */
  get size() {
    throw new Error('Not implemented')
  }

  *[Symbol.iterator]() {
    throw new Error('Not implemented')
  }
}
