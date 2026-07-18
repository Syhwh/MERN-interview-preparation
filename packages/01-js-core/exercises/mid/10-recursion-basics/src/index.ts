
/**
 * Recursion basics. See README.md for the full contract.
 */

/** Factorial of a non-negative integer. factorial(0) === 1. Negative n → RangeError. */
export function factorial(n: number): number {
  if (n === 0) return 1
  if (n < 0) {
    throw new RangeError("n must be non-negative")
  }
  return n * factorial(n - 1)

}

/**
 * The n-th Fibonacci number (fib(0) === 0, fib(1) === 1). Must handle n up to ~50 fast.
 * Negative n → RangeError.
 */
export function fib(n: number, cache = new Map<number, number>()): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError("n must be a non-negative integer")
  }
  if (cache.has(n)) {
    return cache.get(n)!
  }
  if (n === 0) {
    cache.set(n, 0)
    return 0
  }
  if (n === 1) {
    cache.set(n, 1)
    return 1
  }

  const result = fib(n - 1, cache) + fib(n - 2, cache)
  cache.set(n, result)

  return result
}

/** Sum of every number found in an arbitrarily nested array. Non-numbers and NaN ignored. */
export function deepSum(nested: unknown[]): number {
  return nested.reduce<number>((sum, element) => {
    if (Array.isArray(element)) {
      return sum + deepSum(element)
    } else if (typeof element === "number" && !Number.isNaN(element)) {
      return sum + element
    }
    return sum
  }, 0)
}

/** Flat array of every node in pre-order (node, then each child's subtree). */
export function flattenTree(
  node: Record<string, any>,
  childrenKey: string = 'children',
): Record<string, any>[] {
  // if (!node) return []
  const result: Record<string, any>[] = []
  const children = node[childrenKey]
  result.push(node)
  if (!children || children.length === 0) {
    return result
  }
  else {
    for (const child of children) {
      result.push(...flattenTree(child, childrenKey))
    }
  }
  return result
}

/** base ** exp for a non-negative integer exp, computed recursively. power(base, 0) === 1. */
export function power(base: number, exp: number): number {
  if (exp < 0) {
    throw new RangeError("Exponent must be non-negative");
  }
  if (exp === 0) return 1
  return base * power(base, exp - 1)
}
