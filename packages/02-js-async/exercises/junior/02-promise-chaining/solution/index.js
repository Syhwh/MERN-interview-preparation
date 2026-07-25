/**
 * A tiny three-step checkout pipeline. Thread a value through the steps with
 * `.then`, and recover from a rejected promise with `.catch`.
 * See README.md for the full contract.
 */

const STEP_MS = 10

// --- Provided pipeline steps (do not change these) ---

/** Validate an amount: reject a negative number, otherwise pass it through. */
function validate(n) {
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
function applyDiscount(n) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(n - 1), STEP_MS)
  })
}

/** Format the final total as a receipt string. */
function toReceipt(n) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(`total:${n}`), STEP_MS)
  })
}

/**
 * Thread `value` through validate -> applyDiscount -> toReceipt.
 * See README.md for the full contract.
 */
export function chain(value) {
  // Each .then RETURNS the next step's promise, so the chain stays flat and the
  // value threads through. A rejection anywhere skips the rest and surfaces to
  // the caller.
  return validate(value)
    .then((validated) => applyDiscount(validated))
    .then((discounted) => toReceipt(discounted))
}

/**
 * Resolve with the promise's value, or with `fallback` if it rejects.
 * See README.md for the full contract.
 */
export function firstOrDefault(promise, fallback) {
  // One .catch turns any rejection — from anywhere upstream — into the fallback.
  return promise.catch(() => fallback)
}
