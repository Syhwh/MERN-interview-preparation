// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Debounce `fn`: collapse bursts of calls into controlled invocations.
 *
 * See README.md for the full contract.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to debounce.
 * @param {number} waitMs - Quiet period that ends a burst.
 * @param {object} [options]
 * @param {boolean} [options.leading=false] - Invoke on the first call of a burst.
 * @param {boolean} [options.trailing=true] - Invoke after the burst goes quiet.
 * @param {number} [options.maxWaitMs] - Guarantee an invocation at least this often.
 * @returns {F & { cancel(): void, flush(): ReturnType<F> | undefined, pending(): boolean }}
 */
export function debounce(fn, waitMs, options = {}) {
  throw new Error('Not implemented')
}

/**
 * Throttle `fn`: invoke at most once per `waitMs` during constant calls.
 *
 * Equivalent to `debounce(fn, waitMs, { leading, trailing, maxWaitMs: waitMs })`.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to throttle.
 * @param {number} waitMs - Minimum spacing between invocations.
 * @param {object} [options]
 * @param {boolean} [options.leading=true] - Invoke on the first call of a burst.
 * @param {boolean} [options.trailing=true] - Invoke once more after calls stop.
 * @returns {F & { cancel(): void, flush(): ReturnType<F> | undefined, pending(): boolean }}
 */
export function throttle(fn, waitMs, options = {}) {
  throw new Error('Not implemented')
}
