// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Create a batcher that coalesces every `add()` made in the same synchronous
 * tick into a single `processBatch(items)` call, scheduled on the microtask
 * queue (never a timer).
 *
 * See README.md for the full contract (batch boundaries, error semantics,
 * result-length enforcement, flush behavior).
 *
 * @template TItem, TResult
 * @param {(items: TItem[]) => TResult[] | Promise<TResult[]>} processBatch
 *   Receives the batch's items in add-order; must return one result per item,
 *   in the same order.
 * @returns {{
 *   add: (item: TItem) => Promise<TResult>,
 *   flush: () => Promise<void>,
 * }}
 */
export function createBatcher(processBatch) {
  throw new Error('Not implemented')
}
