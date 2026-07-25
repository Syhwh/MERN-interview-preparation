/**
 * Resolve with every value in input order, or reject as soon as any input
 * rejects. See README.md.
 */
export function allOrNothing(promises) {
  return Promise.all(promises)
}

/**
 * Wait for every input to settle, then split the outcomes into fulfilled values
 * and rejection reasons. See README.md.
 */
export async function collectResults(promises) {
  const settled = await Promise.allSettled(promises)
  const fulfilled = []
  const rejected = []
  for (const outcome of settled) {
    if (outcome.status === 'fulfilled') {
      fulfilled.push(outcome.value)
    } else {
      rejected.push(outcome.reason)
    }
  }
  return { fulfilled, rejected }
}
