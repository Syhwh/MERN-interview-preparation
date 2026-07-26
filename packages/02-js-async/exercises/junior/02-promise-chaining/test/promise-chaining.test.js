import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  directPromiseChainSteps,
  directlyCatchesWithFallback,
  findFunction,
  hasAsyncModifier,
  hasAwaitExpression,
  loadSelectedImplementation,
} from '#source-policy'
import { chain, firstOrDefault } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('chain', () => {
  it('threads the value through every step in order', async () => {
    // validate(10) -> applyDiscount 9 -> toReceipt "total:9"
    const p = chain(10)
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toBe('total:9')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('produces the right result for several inputs (each step actually runs)', async () => {
    const p1 = chain(1)
    const p2 = chain(100)
    await vi.advanceTimersByTimeAsync(30)
    await expect(p1).resolves.toBe('total:0')
    await expect(p2).resolves.toBe('total:99')
  })

  it('does not resolve until every step has settled', async () => {
    let settled = false
    const p = chain(5).then((r) => {
      settled = true
      return r
    })
    await vi.advanceTimersByTimeAsync(20) // only two of the three 10ms steps
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(10)
    await p
    expect(settled).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('rejects at validation time and does not schedule later steps', async () => {
    const p = chain(-1)
    let rejection
    const observed = p.catch((error) => {
      rejection = error
    })

    await vi.advanceTimersByTimeAsync(9)
    expect(rejection).toBeUndefined()
    expect(vi.getTimerCount()).toBe(1)

    await vi.advanceTimersByTimeAsync(1)
    await observed
    expect(rejection).toBeInstanceOf(Error)
    expect(rejection.message).toBe('negative not allowed')
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('required promise-chain technique', () => {
  const { sourceFile } = loadSelectedImplementation(import.meta.url)

  it('keeps chain flat with two then calls and no async/await', () => {
    const implementation = findFunction(sourceFile, 'chain')
    expect(
      directPromiseChainSteps(implementation, 'validate', 'value'),
      'chain must directly return the flat validate → applyDiscount → toReceipt chain',
    ).toEqual(['validate', 'applyDiscount', 'toReceipt'])
    expect(hasAsyncModifier(implementation), 'chain must not be async').toBe(false)
    expect(hasAwaitExpression(implementation), 'chain must not use await').toBe(false)
  })

  it('uses one catch for firstOrDefault and no async/await', () => {
    const implementation = findFunction(sourceFile, 'firstOrDefault')
    expect(
      directlyCatchesWithFallback(implementation, 'promise', 'fallback'),
      'firstOrDefault must directly return promise.catch(() => fallback)',
    ).toBe(true)
    expect(
      hasAsyncModifier(implementation),
      'firstOrDefault must not be async',
    ).toBe(false)
    expect(
      hasAwaitExpression(implementation),
      'firstOrDefault must not use await',
    ).toBe(false)
  })
})

describe('firstOrDefault', () => {
  it('resolves with the promise value when it fulfills', async () => {
    await expect(firstOrDefault(Promise.resolve('ok'), 'fallback')).resolves.toBe('ok')
  })

  it('resolves with the fallback when the promise rejects', async () => {
    const rejected = Promise.reject(new Error('boom'))
    // An unsolved candidate may throw before subscribing to the input promise.
    void rejected.catch(() => {})
    await expect(
      firstOrDefault(rejected, 'fallback'),
    ).resolves.toBe('fallback')
  })

  it('catches a rejected chain in one place and returns the fallback', async () => {
    const p = firstOrDefault(chain(-1), 'no-receipt')
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toBe('no-receipt')
  })

  it('passes a successful chain result straight through', async () => {
    const p = firstOrDefault(chain(10), 'no-receipt')
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toBe('total:9')
  })

  it('never throws synchronously — always returns a promise', async () => {
    const rejected = Promise.reject(new Error('x'))
    // Keep the input observed even when a broken candidate never attaches `.catch`.
    void rejected.catch(() => {})
    const p = firstOrDefault(rejected, 0)
    expect(typeof p.then).toBe('function')
    await expect(p).resolves.toBe(0)
  })
})
