/**
 * Settle every input and partition outcomes into fulfilled values and rejection reasons.
 * See README.md for the full contract.
 */
export async function settleAll(promises) {
  const settled = await Promise.allSettled(promises)
  const fulfilled = []
  const rejected = []
  for (const outcome of settled) {
    if (outcome.status === 'fulfilled') fulfilled.push(outcome.value)
    else rejected.push(outcome.reason)
  }
  return { fulfilled, rejected }
}

/**
 * Resolve with the first input that fulfills; reject with AggregateError if all reject.
 * See README.md for the full contract.
 */
export function firstSuccessful(promises) {
  // Promise.any is exactly this: first fulfillment wins, and if every input rejects it
  // rejects with an AggregateError whose `.errors` holds every reason in input order.
  return Promise.any(promises)
}

/**
 * Resolve an object of promises into an object of resolved values, preserving keys.
 * See README.md for the full contract.
 */
export async function allKeyed(obj) {
  const keys = Object.keys(obj)
  const values = await Promise.all(keys.map((key) => obj[key]))
  const result = {}
  keys.forEach((key, i) => {
    result[key] = values[i]
  })
  return result
}
