/**
 * Factorial, three ways. See README.md for the full contract.
 */

/** Reject anything that isn't a non-negative integer, before we recurse. */
function assertNonNegativeInteger(n) {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) {
    throw new RangeError(
      `factorial expects a non-negative integer, received ${String(n)}`,
    )
  }
}

export function factorial(n) {
  assertNonNegativeInteger(n)
  // Base case terminates the recursion; the multiply is "work after the call",
  // so this frame must stay on the stack until the sub-call returns (not a tail call).
  return n === 0 ? 1n : BigInt(n) * factorial(n - 1)
}

export function factorialTail(n, acc = 1n) {
  assertNonNegativeInteger(n)
  // The multiply happens BEFORE recursing, so the recursive call is in tail
  // position — nothing is left to do with its result but return it.
  return n === 0 ? acc : factorialTail(n - 1, acc * BigInt(n))
}

/**
 * Drive a thunk-returning computation to completion. Each thunk represents "the
 * next step"; because the step RETURNS the next thunk instead of calling it, the
 * stack never grows — this loop is the only frame, so depth is O(1) for any n.
 */
function trampoline(thunk) {
  let result = thunk
  while (typeof result === 'function') {
    result = result()
  }
  return result
}

/** One factorial step: return the accumulator, or a thunk for the next step. */
function factorialStep(n, acc) {
  if (n === 0) return acc
  return () => factorialStep(n - 1, acc * BigInt(n))
}

export function factorialTrampoline(n) {
  assertNonNegativeInteger(n)
  return trampoline(() => factorialStep(n, 1n))
}
