/**
 * Two ways to run a list of async task factories: one at a time, or all at once.
 * The difference is timing and load. See README.md for the full contract.
 */

/**
 * Run task factories one after another, awaiting each before starting the next.
 * See README.md for the full contract.
 */
export async function runSequential(tasks) {
  const results = []
  for (const task of tasks) {
    // await inside the loop is the point: the next task is not even started
    // until the previous one settles. Total time ~= the sum of durations.
    results.push(await task())
  }
  return results
}

/**
 * Start every task factory at once; resolve to results in input order.
 * See README.md for the full contract.
 */
export function runParallel(tasks) {
  // Mapping invokes every factory synchronously (all start now); Promise.all
  // realigns the results to input order. Total time ~= the longest duration.
  return Promise.all(tasks.map((task) => task()))
}
