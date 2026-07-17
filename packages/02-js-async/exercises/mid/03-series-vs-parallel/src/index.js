// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Run an array of async task factories one after another, in order.
 *
 * @template T
 * @param {Array<() => Promise<T>>} tasks
 * @returns {Promise<T[]>} results in input order
 */
export function runSeries(tasks) {
  throw new Error('Not implemented')
}

/**
 * Run an array of async task factories all at once; resolve to results in input order.
 *
 * @template T
 * @param {Array<() => Promise<T>>} tasks
 * @returns {Promise<T[]>}
 */
export function runParallel(tasks) {
  throw new Error('Not implemented')
}

/**
 * Map `items` sequentially through `asyncFn`, awaiting each before the next.
 *
 * @template I, O
 * @param {I[]} items
 * @param {(item: I, index: number) => Promise<O>} asyncFn
 * @returns {Promise<O[]>} results in input order
 */
export function mapSeries(items, asyncFn) {
  throw new Error('Not implemented')
}
