/**
 * Return the argument unchanged, preserving its exact type. The `<T>` makes the
 * output type follow the input rather than collapsing to `unknown`.
 */
export function identity<T>(x: T): T {
  return x
}

/**
 * Return the first element of `arr`, or `undefined` when the array is empty.
 * Under `noUncheckedIndexedAccess`, `arr[0]` is already `T | undefined`, so the
 * return type is honest without a manual length check.
 */
export function first<T>(arr: readonly T[]): T | undefined {
  return arr[0]
}

/**
 * Return the last element of `arr`, or `undefined` when the array is empty.
 */
export function last<T>(arr: readonly T[]): T | undefined {
  return arr[arr.length - 1]
}

/**
 * A last-in-first-out stack of `T` values backed by a private array. State lives
 * on the instance — never in module scope — so independent stacks don't collide.
 */
export class Stack<T> {
  #items: T[] = []

  push(item: T): void {
    this.#items.push(item)
  }

  pop(): T | undefined {
    return this.#items.pop()
  }

  peek(): T | undefined {
    return this.#items[this.#items.length - 1]
  }

  size(): number {
    return this.#items.length
  }
}
