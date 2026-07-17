/**
 * Rejection type for exhausted retries. `.attempts` is the total number of
 * calls made; the native `cause` option carries the last underlying error so
 * callers (and log pipelines) keep the full failure chain.
 */
export class RetryError extends Error {
  constructor(attempts, cause) {
    super(`All ${attempts} attempts failed`, { cause })
    this.name = 'RetryError'
    this.attempts = attempts
  }
}

/**
 * Abortable sleep. Symmetric cleanup: the abort path clears the timer, the
 * timer path removes the abort listener — no leaks in either direction.
 */
function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * Call `fn(attempt)` (1-based) until it succeeds, with capped exponential
 * backoff between failed attempts. See README.md for the full contract.
 */
export async function retry(fn, options = {}) {
  const {
    retries = 3,
    baseDelayMs = 100,
    factor = 2,
    maxDelayMs = Infinity,
    jitter = (delay) => delay,
    shouldRetry = () => true,
    signal,
    onRetry,
  } = options

  const totalAttempts = retries + 1
  for (let attempt = 1; attempt <= totalAttempts; attempt++) {
    // Covers both "aborted before the first call" (fn never invoked) and
    // "aborted while fn was running" (no further attempts).
    if (signal?.aborted) throw signal.reason

    try {
      // `await` unifies plain values, promises, and synchronous throws:
      // everything lands in this try/catch through the same path.
      return await fn(attempt)
    } catch (error) {
      // Non-retryable errors surface as themselves — wrapping a 400 in a
      // RetryError would hide the actual failure from callers' catch logic.
      if (!shouldRetry(error, attempt)) throw error
      if (attempt === totalAttempts) throw new RetryError(totalAttempts, error)

      // Cap BEFORE jitter, so jitter maps into the final [0, capped] budget;
      // onRetry is told the post-jitter delay that will actually be waited.
      const capped = Math.min(baseDelayMs * factor ** (attempt - 1), maxDelayMs)
      const delayMs = jitter(capped, attempt)
      onRetry?.(error, attempt, delayMs)
      await wait(delayMs, signal)
    }
  }
  // Unreachable: the loop always returns or throws on the last attempt.
}
