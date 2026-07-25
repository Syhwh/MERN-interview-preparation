/**
 * Placement assessment — js-core.
 *
 * Closed-book. Implement every function below; each capability thread is graded
 * independently, so finish the threads you are confident in first.
 */

/**
 * Return a NEW player object with `score` replaced. Every other field is kept as-is.
 * The input object must not be modified.
 *
 * @param {{ name: string, score: number, [key: string]: unknown }} player
 * @param {number} score
 * @returns {{ name: string, score: number, [key: string]: unknown }} a fresh object — never the input
 */
export function withScore(player, score) {
  throw new Error('Not implemented')
}

/**
 * Return a NEW array with `tag` appended at the end. The input array must not be
 * modified — no push, no splice, no length tricks.
 *
 * @param {string[]} tags
 * @param {string} tag
 * @returns {string[]} a fresh array — never the input
 */
export function addTag(tags, tag) {
  throw new Error('Not implemented')
}

/**
 * Return the names of every product with `stock > 0`, in the same order the
 * products appear in the input.
 *
 * @param {Array<{ name: string, price: number, stock: number }>} products
 * @returns {string[]}
 */
export function inStockNames(products) {
  throw new Error('Not implemented')
}

/**
 * Return a NEW array of the products ordered by ascending `price`. Products with
 * equal prices keep their original relative order (stable). The input array's
 * order must be exactly as the caller left it after this function returns.
 *
 * @param {Array<{ name: string, price: number, stock: number }>} products
 * @returns {Array<{ name: string, price: number, stock: number }>} a fresh, sorted array
 */
export function sortedByPrice(products) {
  throw new Error('Not implemented')
}

/**
 * Return the total inventory value: the sum of `price * stock` over all products.
 * An empty catalogue is worth 0.
 *
 * @param {Array<{ name: string, price: number, stock: number }>} products
 * @returns {number}
 */
export function totalStockValue(products) {
  throw new Error('Not implemented')
}

/**
 * Create a counter starting at `start`. Each call to `makeCounter` returns a counter
 * with its OWN private count — counters never share state.
 *
 * - `increment()` adds 1 and returns the new count.
 * - `value()` returns the current count without changing it.
 *
 * @param {number} [start=0]
 * @returns {{ increment: () => number, value: () => number }}
 */
export function makeCounter(start = 0) {
  throw new Error('Not implemented')
}

/**
 * Create an accumulator starting at `initial`. The returned function adds its
 * argument to a private running total and returns the new total. Each call to
 * `makeAccumulator` owns an independent total.
 *
 * @param {number} [initial=0]
 * @returns {(n: number) => number}
 */
export function makeAccumulator(initial = 0) {
  throw new Error('Not implemented')
}

/**
 * Permanently bind each listed method of `obj` to `obj`, so the methods keep working
 * when extracted from the object and passed around as plain callbacks.
 *
 * - Rebinds IN PLACE (replaces `obj[name]`) and returns the same `obj`.
 * - Throws a TypeError if any listed name is not a function on `obj`.
 *
 * @template {Record<string, unknown>} T
 * @param {T} obj
 * @param {string[]} methodNames
 * @returns {T} the same object, with the listed methods bound
 */
export function bindAll(obj, methodNames) {
  throw new Error('Not implemented')
}
