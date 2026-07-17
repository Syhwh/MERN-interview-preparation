// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Run async task factories in series or in parallel, resolving in input order.
 *
 * See README.md for the full contract.
 */

/**
 * Run an array of async task factories one after another, in order.
 */
export function runSeries<T>(tasks: Array<() => Promise<T>>): Promise<T[]> {
  void tasks
  throw new Error('Not implemented')
}

/**
 * Run an array of async task factories all at once; resolve to results in input order.
 */
export function runParallel<T>(tasks: Array<() => Promise<T>>): Promise<T[]> {
  void tasks
  throw new Error('Not implemented')
}

/**
 * Map `items` sequentially through `asyncFn`, awaiting each before the next.
 */
export function mapSeries<I, O>(
  items: I[],
  asyncFn: (item: I, index: number) => Promise<O>,
): Promise<O[]> {
  void items
  void asyncFn
  throw new Error('Not implemented')
}
