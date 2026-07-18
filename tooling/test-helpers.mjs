import { expect } from 'vitest'

/**
 * Recursively freeze a value so any attempt to mutate it throws (ESM runs in strict
 * mode). Pass a function's inputs through this to hard-enforce purity: a solution that
 * mutates its argument throws instead of silently corrupting the input.
 *
 * @template T
 * @param {T} value
 * @returns {T} the same value, deeply frozen
 */
export function deepFreeze(value) {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const key of Reflect.ownKeys(value)) {
      deepFreeze(value[key])
    }
  }
  return value
}

/**
 * Assert that calling `fn(...args)` twice yields deeply-equal results. Catches leaked
 * mutable state (e.g. a memo cache that corrupts across calls) and other non-determinism.
 *
 * @template R
 * @param {(...a: any[]) => R} fn
 * @param {...any} args
 * @returns {R} the first result (for further assertions)
 */
export function expectDeterministic(fn, ...args) {
  const first = fn(...args)
  const second = fn(...args)
  expect(second).toEqual(first)
  return first
}

/**
 * Assert that `run(input)` does not observably mutate `input` (structural snapshot
 * compare). Softer than {@link deepFreeze} — use when you also need the function to run
 * on a live (unfrozen) structure. Combine both for the strongest guarantee.
 *
 * @param {unknown} input
 * @param {(input: any) => unknown} run
 */
export function expectNoMutation(input, run) {
  const before = structuredClone(input)
  run(input)
  expect(input).toEqual(before)
}
