/**
 * Factorial of a non-negative integer. factorial(0) === 1.
 * A negative or non-integer n throws a RangeError.
 */
export function factorial(n) {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError('factorial requires a non-negative integer')
  }
  if (n <= 1) return 1
  return n * factorial(n - 1)
}

/**
 * The n-th Fibonacci number. Iterative bottom-up: O(n) time, O(1) space, no recursion
 * depth to overflow and no exponential recomputation. A negative or non-integer n throws.
 */
export function fib(n) {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError('fib requires a non-negative integer')
  }
  if (n === 0) return 0
  let prev = 0
  let curr = 1
  for (let i = 2; i <= n; i++) {
    ;[prev, curr] = [curr, prev + curr]
  }
  return curr
}

/**
 * Sum of every FINITE number found in an arbitrarily nested array. Recurses into arrays
 * only; NaN, ±Infinity, strings, and every non-number are ignored (no coercion).
 */
export function deepSum(nested) {
  let total = 0
  for (const item of nested) {
    if (Array.isArray(item)) {
      total += deepSum(item)
    } else if (typeof item === 'number' && Number.isFinite(item)) {
      total += item
    }
  }
  return total
}

/**
 * Flat array of every node in pre-order (node, then each child's subtree, left to right).
 * Returns the original node references — cloning would waste work and lose identity.
 */
export function flattenTree(node, childrenKey = 'children') {
  const result = [node]
  const children = node[childrenKey] ?? []
  for (const child of children) {
    result.push(...flattenTree(child, childrenKey))
  }
  return result
}

/**
 * base ** exp for a non-negative integer exp, computed recursively. power(base, 0) === 1.
 * A negative or non-integer exp throws a RangeError (rather than recursing forever).
 */
export function power(base, exp) {
  if (!Number.isInteger(exp) || exp < 0) {
    throw new RangeError('power requires a non-negative integer exponent')
  }
  if (exp === 0) return 1
  return base * power(base, exp - 1)
}
