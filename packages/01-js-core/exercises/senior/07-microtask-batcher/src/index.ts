// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Create a batcher that coalesces every `add()` made in the same synchronous
 * tick into a single `processBatch(items)` call, scheduled on the microtask
 * queue (never a timer).
 *
 * See README.md for the full contract (batch boundaries, error semantics,
 * result-length enforcement, flush behavior).
 */

export interface Batcher<TItem, TResult> {
  add(item: TItem): Promise<TResult>
  flush(): Promise<void>
}

/**
 * @param processBatch Receives the batch's items in add-order; must return one
 *   result per item, in the same order.
 */
export function createBatcher<TItem, TResult>(
  processBatch: (items: TItem[]) => TResult[] | Promise<TResult[]>,
): Batcher<TItem, TResult> {
  void processBatch
  throw new Error('Not implemented')
}
