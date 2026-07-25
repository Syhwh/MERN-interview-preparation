// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Run a list of async task factories either one at a time or all at once.
 * See README.md for the full contract.
 */

/**
 * Run task factories one after another, awaiting each before starting the next.
 */
export async function runSequential<T>(tasks: Array<() => Promise<T>>): Promise<T[]> {
  // TODO: loop over `tasks`; `await` each `task()` in turn and collect the
  // results in input order. Do NOT start the next task early.
  void tasks
  throw new Error('Not implemented')
}

/**
 * Start every task factory at once; resolve to results in input order.
 */
export function runParallel<T>(tasks: Array<() => Promise<T>>): Promise<T[]> {
  // TODO: call every task() so they all start now, and use Promise.all so the
  // results come back in input order.
  void tasks
  throw new Error('Not implemented')
}
