/**
 * Recursive array-sum drills. See SOLUTION.md for the reasoning.
 */

/**
 * Linear, non-tail recursion: head + sum(rest). Each frame is suspended waiting on the
 * result of `sum(rest)`, so the call stack grows to arr.length — fine for small inputs,
 * fatal for large ones (that's what sumSafe fixes).
 *
 * @param {number[]} arr
 * @returns {number}
 */
export function sum(arr) {
  if (arr.length === 0) return 0
  const [head, ...rest] = arr
  return head + sum(rest)
}

/**
 * Tail-recursive: the running total is carried in `acc`, and the recursive call is the
 * last thing evaluated (nothing waits on its result). Note that V8 does NOT optimize
 * tail calls, so this still grows the stack — tail *shape* is not stack *safety* in JS.
 *
 * @param {number[]} arr
 * @param {number} [acc=0]
 * @returns {number}
 */
export function sumTail(arr, acc = 0) {
  if (arr.length === 0) return acc
  const [head, ...rest] = arr
  return sumTail(rest, acc + head)
}

/**
 * Tree recursion: recurse into every sub-array, add every number leaf. Skips non-number
 * leaves and NaN (adding NaN would poison the whole total).
 *
 * @param {readonly unknown[]} nested
 * @returns {number}
 */
export function sumDeep(nested) {
  let total = 0
  for (const item of nested) {
    if (Array.isArray(item)) {
      total += sumDeep(item)
    } else if (typeof item === 'number' && !Number.isNaN(item)) {
      total += item
    }
  }
  return total
}

/**
 * Stack-safe sum via a trampoline. The recursion is expressed as thunks (a step returns
 * a zero-arg function representing "the rest of the work"); the driver loop bounces those
 * thunks one at a time, so only one frame is ever live regardless of arr.length. This is
 * how you keep an inherently recursive computation from overflowing the stack in a
 * language without tail-call optimization.
 *
 * @param {number[]} arr
 * @returns {number}
 */
export function sumSafe(arr) {
  const step = (i, acc) => {
    if (i >= arr.length) return acc
    // Return the continuation instead of calling it: the frame unwinds immediately.
    return () => step(i + 1, acc + arr[i])
  }
  let result = step(0, 0)
  while (typeof result === 'function') {
    result = result()
  }
  return result
}
