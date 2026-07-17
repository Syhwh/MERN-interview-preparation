/**
 * Factorial of a non-negative integer. factorial(0) === 1. Negative n → RangeError.
 */
export function factorial(n) {
  if (n < 0) throw new RangeError('factorial is undefined for negative numbers')
  if (n <= 1) return 1
  return n * factorial(n - 1)
}

/**
 * The n-th Fibonacci number. Memoized so fib(50) is instant and never overflows the stack.
 * Negative n → RangeError.
 */
export function fib(n) {
  if (n < 0) throw new RangeError('fib is undefined for negative numbers')
  // Iterative bottom-up: O(n) time, O(1) space, no recursion depth to blow.
  let prev = 0
  let curr = 1
  if (n === 0) return prev
  for (let i = 2; i <= n; i++) {
    ;[prev, curr] = [curr, prev + curr]
  }
  return curr
}

/**
 * Sum of every number found in an arbitrarily nested array. Non-numbers and NaN ignored.
 */
export function deepSum(nested) {
  let total = 0
  for (const item of nested) {
    if (Array.isArray(item)) {
      total += deepSum(item)
    } else if (typeof item === 'number' && !Number.isNaN(item)) {
      total += item
    }
  }
  return total
}

/**
 * Flat array of every node in pre-order (node, then each child's subtree).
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
 */
export function power(base, exp) {
  if (exp === 0) return 1
  return base * power(base, exp - 1)
}
