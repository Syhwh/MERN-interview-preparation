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
  const result = []
  const walk = (current, seen) => {
    result.push(current)
    // Own-property check: a bare `current[childrenKey]` reads through the prototype
    // chain, so a node created with Object.create({children: [...]}) would traverse
    // children it does not actually have.
    if (!Object.hasOwn(current, childrenKey)) return
    const children = current[childrenKey]
    if (children == null) return
    // A non-array `children` is malformed data, not a leaf. Without this guard a string
    // value iterates its characters and silently yields bogus "nodes".
    if (!Array.isArray(children)) {
      throw new TypeError(
        `flattenTree: node[${JSON.stringify(childrenKey)}] must be an array or nullish`,
      )
    }
    for (const child of children) {
      if (seen.has(child)) {
        throw new TypeError('flattenTree: input contains a circular reference')
      }
      seen.add(child)
      walk(child, seen)
      seen.delete(child)
    }
  }
  walk(node, new Set([node]))
  return result
}

/**
 * base ** exp for a non-negative integer exp, computed recursively. power(base, 0) === 1.
 * A negative or non-integer exp throws a RangeError (rather than recursing forever).
 *
 * Exponentiation by squaring: O(log exp) frames instead of O(exp). The linear version
 * recurses once per unit of `exp`, so it dies on the stack long before the contract's
 * "a result too large overflows to Infinity" can happen — power(2, 100000) threw a
 * RangeError instead of returning Infinity. At log depth even power(2, 1e9) is ~30 frames.
 */
export function power(base, exp) {
  if (!Number.isInteger(exp) || exp < 0) {
    throw new RangeError('power requires a non-negative integer exponent')
  }
  if (exp === 0) return 1
  const half = power(base, Math.floor(exp / 2))
  return exp % 2 === 0 ? half * half : half * half * base
}
