/**
 * Create a batcher that coalesces every `add()` made in the same synchronous
 * tick into a single `processBatch(items)` call, scheduled on the microtask
 * queue. See README.md for the full contract.
 *
 * @template TItem, TResult
 * @param {(items: TItem[]) => TResult[] | Promise<TResult[]>} processBatch
 * @returns {{
 *   add: (item: TItem) => Promise<TResult>,
 *   flush: () => Promise<void>,
 * }}
 */
export function createBatcher(processBatch) {
  /**
   * The batch currently accepting items; null when nothing is queued.
   * @type {null | { items: unknown[], settlers: Array<{ resolve: Function, reject: Function }>, completion: Promise<void> | null }}
   */
  let pending = null

  /**
   * Run one batch to completion. Never rejects: every outcome — success,
   * throw, rejection, contract violation — is delivered through the callers'
   * per-item promises, so `flush()` can await this without leaking an
   * unhandled rejection.
   */
  async function runBatch({ items, settlers }) {
    let results
    try {
      results = await processBatch(items)
      if (!Array.isArray(results)) {
        throw new Error(
          `processBatch must return an array of results, got ${results === null ? 'null' : typeof results}`,
        )
      }
      if (results.length !== items.length) {
        throw new Error(
          `processBatch returned ${results.length} result(s) for a batch of ${items.length} item(s); expected one result per item`,
        )
      }
    } catch (error) {
      for (const { reject } of settlers) reject(error)
      return
    }
    settlers.forEach(({ resolve }, index) => resolve(results[index]))
  }

  /**
   * Hand a batch to runBatch exactly once — flush() and the scheduled
   * microtask can both get here, and whichever is second must reuse the
   * first's completion promise instead of re-processing.
   */
  function dispatch(batch) {
    if (batch.completion === null) {
      // Detach BEFORE invoking processBatch: adds that happen mid-flight
      // (including reentrant adds from inside processBatch) open a new batch
      // rather than mutating one that is already being processed.
      if (pending === batch) pending = null
      batch.completion = runBatch(batch)
    }
    return batch.completion
  }

  function add(item) {
    if (pending === null) {
      const created = { items: [], settlers: [], completion: null }
      pending = created
      // The first add of a tick owns the scheduling; everything added before
      // the stack unwinds joins `created` and rides the same microtask.
      queueMicrotask(() => dispatch(created))
    }
    const batch = pending
    batch.items.push(item)
    return new Promise((resolve, reject) => {
      batch.settlers.push({ resolve, reject })
    })
  }

  function flush() {
    if (pending === null) return Promise.resolve()
    return dispatch(pending)
  }

  return { add, flush }
}
