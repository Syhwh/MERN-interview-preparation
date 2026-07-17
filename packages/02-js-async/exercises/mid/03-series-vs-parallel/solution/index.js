/**
 * Run an array of async task factories one after another, in order.
 * See README.md for the full contract.
 */
export async function runSeries(tasks) {
  const results = []
  for (const task of tasks) {
    // Sequential by construction: the next task is not even started until the
    // previous one settles — so a rejection stops the chain here.
    results.push(await task())
  }
  return results
}

/**
 * Run an array of async task factories all at once; results in input order.
 * See README.md for the full contract.
 */
export function runParallel(tasks) {
  // Invoke every factory synchronously (all start now), then Promise.all keeps
  // the results aligned to input order regardless of settle order.
  return Promise.all(tasks.map((task) => task()))
}

/**
 * Map `items` sequentially through `asyncFn`, awaiting each before the next.
 * See README.md for the full contract.
 */
export async function mapSeries(items, asyncFn) {
  const results = []
  let index = 0
  for (const item of items) {
    results.push(await asyncFn(item, index++))
  }
  return results
}
