/**
 * Resolve (with undefined) after `ms` milliseconds. See README.md.
 */
export function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

/**
 * Resolve with `promise`'s value if it settles within `ms`, otherwise reject
 * with `new Error('timeout')`. See README.md.
 */
export function timeout(promise, ms) {
  let timer
  const clock = new Promise((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms)
  })
  // Whoever settles first wins the race. Clear the loser's timer either way so
  // a won race does not leave a pending timeout dangling.
  return Promise.race([promise, clock]).finally(() => clearTimeout(timer))
}

/**
 * Resolve with `check()`'s result after `ms` milliseconds. See README.md.
 */
export function pollOnce(check, ms) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(check()), ms)
  })
}
