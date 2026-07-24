import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

  it('rejects when a step rejects, propagating the error to the caller', async () => {
    const p = chain(-1)
    const assertion = expect(p).rejects.toThrow('negative not allowed')
    await vi.advanceTimersByTimeAsync(30)
    await assertion
  })
})

describe('firstOrDefault', () => {
  it('resolves with the promise value when it fulfills', async () => {
    await expect(firstOrDefault(Promise.resolve('ok'), 'fallback')).resolves.toBe('ok')
  })

  it('resolves with the fallback when the promise rejects', async () => {
    await expect(
      firstOrDefault(Promise.reject(new Error('boom')), 'fallback'),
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
    const p = firstOrDefault(Promise.reject(new Error('x')), 0)
    expect(typeof p.then).toBe('function')
    await expect(p).resolves.toBe(0)
  })
})
