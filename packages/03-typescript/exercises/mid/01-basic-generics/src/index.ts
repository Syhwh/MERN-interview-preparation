/**
 * Return the argument unchanged, preserving its exact type.
 */
export function identity<T>(x: T): T {
  throw new Error('Not implemented')
}

/**
 * Return the first element of `arr`, or `undefined` when the array is empty.
 */
export function first<T>(arr: readonly T[]): T | undefined {
  throw new Error('Not implemented')
}

/**
 * Return the last element of `arr`, or `undefined` when the array is empty.
 */
export function last<T>(arr: readonly T[]): T | undefined {
  throw new Error('Not implemented')
}

/**
 * A last-in-first-out stack of `T` values. See README.md for the contract.
 */
export class Stack<T> {
  /** Push a value onto the top of the stack. */
  push(item: T): void {
    throw new Error('Not implemented')
  }

  /** Remove and return the top value, or `undefined` when the stack is empty. */
  pop(): T | undefined {
    throw new Error('Not implemented')
  }

  /** Return the top value without removing it, or `undefined` when empty. */
  peek(): T | undefined {
    throw new Error('Not implemented')
  }

  /** The number of values currently on the stack. */
  size(): number {
    throw new Error('Not implemented')
  }
}
