// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A singly linked list with O(1) push/unshift/shift/size.
 * See README.md for the full contract.
 */
export class LinkedList<T> {
  /** Append a value to the tail. Returns the new size. */
  push(value: T): number {
    void value
    throw new Error('Not implemented')
  }

  /** Remove and return the tail value. */
  pop(): T | undefined {
    throw new Error('Not implemented')
  }

  /** Prepend a value to the head. Returns the new size. */
  unshift(value: T): number {
    void value
    throw new Error('Not implemented')
  }

  /** Remove and return the head value. */
  shift(): T | undefined {
    throw new Error('Not implemented')
  }

  /** Value at index `i` (0-based), or undefined if out of range. */
  get(i: number): T | undefined {
    void i
    throw new Error('Not implemented')
  }

  /** Values head-to-tail as an array. */
  toArray(): T[] {
    throw new Error('Not implemented')
  }

  /** Reverse the list in place. */
  reverse(): this {
    throw new Error('Not implemented')
  }

  get size(): number {
    throw new Error('Not implemented')
  }

  *[Symbol.iterator](): Generator<T> {
    throw new Error('Not implemented')
  }
}
