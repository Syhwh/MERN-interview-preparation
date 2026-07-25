// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Thread a value through a chain of promise-returning steps, and recover from a
 * rejection with a single .catch. See README.md for the full contract.
 */

const STEP_MS = 10

// --- Provided pipeline steps (do not change these) ---

/** Validate an amount: reject a negative number, otherwise pass it through. */
function validate(n: number): Promise<number> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (n < 0) {
        reject(new Error('negative not allowed'))
      } else {
        resolve(n)
      }
    }, STEP_MS)
  })
}

/** Apply a fixed discount of 1. */
function applyDiscount(n: number): Promise<number> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(n - 1), STEP_MS)
  })
}

/** Format the final total as a receipt string. */
function toReceipt(n: number): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(`total:${n}`), STEP_MS)
  })
}

/**
 * Thread `value` through validate -> applyDiscount -> toReceipt.
 */
export function chain(value: number): Promise<string> {
  // TODO: return validate(value), then .then(applyDiscount), then .then(toReceipt).
  // Return each step's promise FROM the .then callback so the value threads through.
  void value
  void validate
  void applyDiscount
  void toReceipt
  throw new Error('Not implemented')
}

/**
 * Resolve with the promise's value, or with `fallback` if it rejects.
 */
export function firstOrDefault<T>(promise: Promise<T>, fallback: T): Promise<T> {
  // TODO: return `promise`, but attach a single .catch that resolves to `fallback`.
  void promise
  void fallback
  throw new Error('Not implemented')
}
