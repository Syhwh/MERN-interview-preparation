/**
 * Recursively count things at any depth. See README.md for the full contract.
 */

/** A container is an array or a plain object (proto Object.prototype or null). */
function isContainer(value) {
  if (Array.isArray(value)) return true
  if (value === null || typeof value !== 'object') return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/** The child values of a container: array elements, or a plain object's values. */
function childrenOf(container) {
  return Array.isArray(container) ? container : Object.values(container)
}

/** SameValueZero: like ===, but NaN equals NaN (and +0 equals -0). */
function sameValueZero(a, b) {
  return a === b || (a !== a && b !== b)
}

export function countDeep(nested, predicate) {
  if (isContainer(nested)) {
    // Recursive case: sum the counts of every child subtree.
    return childrenOf(nested).reduce(
      (total, child) => total + countDeep(child, predicate),
      0,
    )
  }
  // Base case: a leaf contributes 1 iff it matches.
  return predicate(nested) ? 1 : 0
}

export function countOccurrences(nested, target) {
  // Reuse the walk; a value "occurs" when it SameValueZero-equals target.
  return countDeep(nested, (value) => sameValueZero(value, target))
}

export function maxDepth(nested) {
  if (!isContainer(nested)) return 0 // base case: a leaf is depth 0
  // A container is one level deeper than its deepest child. Reduce, NOT
  // `Math.max(0, ...depths)` — spreading passes every child's depth as a
  // separate argument, which blows the call stack past ~125k children even
  // though the nesting is shallow. The 0 seed makes an empty container
  // resolve to depth 1 with no special branch.
  return (
    1 +
    childrenOf(nested).reduce(
      (deepest, child) => Math.max(deepest, maxDepth(child)),
      0,
    )
  )
}
