// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Stack, Queue, and MinStack. See README.md for the full contract.
 */

/** A LIFO stack. */
export class Stack<T> {
  push(value: T): void {
    void value
    throw new Error('Not implemented')
  }

  pop(): T | undefined {
    throw new Error('Not implemented')
  }

  peek(): T | undefined {
    throw new Error('Not implemented')
  }

  isEmpty(): boolean {
    throw new Error('Not implemented')
  }

  get size(): number {
    throw new Error('Not implemented')
  }
}

/** A FIFO queue with amortized-O(1) dequeue. */
export class Queue<T> {
  enqueue(value: T): void {
    void value
    throw new Error('Not implemented')
  }

  dequeue(): T | undefined {
    throw new Error('Not implemented')
  }

  peek(): T | undefined {
    throw new Error('Not implemented')
  }

  isEmpty(): boolean {
    throw new Error('Not implemented')
  }

  get size(): number {
    throw new Error('Not implemented')
  }
}

/** A LIFO stack that also reports its minimum in O(1). */
export class MinStack<T extends number = number> {
  push(value: T): void {
    void value
    throw new Error('Not implemented')
  }

  pop(): T | undefined {
    throw new Error('Not implemented')
  }

  peek(): T | undefined {
    throw new Error('Not implemented')
  }

  getMin(): T | undefined {
    throw new Error('Not implemented')
  }

  get size(): number {
    throw new Error('Not implemented')
  }
}
