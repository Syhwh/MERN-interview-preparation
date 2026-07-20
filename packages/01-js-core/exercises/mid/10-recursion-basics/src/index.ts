
/**
 * Recursion basics. See README.md for the full contract.
 */

/**
 * Factorial of a non-negative integer. factorial(0) === 1.
 * A negative OR non-integer n throws a RangeError.
 */
export function factorial(n: number): number {
  if (n === 0) return 1
  if (n < 0) {
    throw new RangeError("n must be non-negative")
  }
  return n * factorial(n - 1)

}

/**
 * The n-th Fibonacci number (fib(0) === 0, fib(1) === 1). Must run in linear time
 * (memoize or iterate). A negative OR non-integer n throws a RangeError.
 */
export function fib(n: number,): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError("n must be a non-negative integer")
  }
  const cache = new Map<number, number>()
  function calculate(num: number): number {
    if (cache.has(num)) {
      return cache.get(num)!
    }
    if (num === 0) return 0;
    if (num === 1) return 1;

    const results = calculate(num - 1) + calculate(num - 2)
    cache.set(num, results)
    return results

  }

  return calculate(n)
}

/**
 * Sum of every FINITE number in an arbitrarily nested array. Recurses into arrays only;
 * NaN, ±Infinity, strings, and all non-numbers are ignored (no coercion). Pure.
 */
export function deepSum(nested: unknown[]): number {
  return nested.reduce<number>((sum, element) => {
    if (Array.isArray(element)) {
      return sum + deepSum(element)
    } else if (typeof element === "number" && Number.isFinite(element)) {
      return sum + element
    }
    return sum
  }, 0)
}

/**
 * Flat array of every node in pre-order (node, then each child's subtree, left to right).
 * Children live under node[childrenKey]; missing/empty means leaf. Do not mutate the tree.
 */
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

/**
 * base ** exp for a non-negative integer exp, computed recursively. power(base, 0) === 1.
 * A negative OR non-integer exp throws a RangeError.
 */
export function power(base: number, exp: number): number {
  if (exp < 0) {
    throw new RangeError("Exponent must be non-negative");
  }
  if (exp === 0) return 1
  return base * power(base, exp - 1)
}
