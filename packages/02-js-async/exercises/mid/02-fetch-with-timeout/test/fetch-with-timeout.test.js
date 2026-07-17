import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TimeoutError, withTimeout } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

/** A promise that resolves with `value` after `ms` (fake) milliseconds. */
function delay(ms, value) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

/** A promise that rejects with `err` after `ms` (fake) milliseconds. */
function delayReject(ms, err) {
  return new Promise((_resolve, reject) => setTimeout(() => reject(err), ms))
}

describe('withTimeout — normal cases', () => {
  it('resolves with the underlying value when it settles before the timeout', async () => {
    const p = withTimeout(delay(100, 'ok'), 1000)
    await vi.advanceTimersByTimeAsync(100)
    await expect(p).resolves.toBe('ok')
  })

  it('clears the timeout timer once the underlying promise wins', async () => {
    const p = withTimeout(delay(100, 'ok'), 1000)
    await vi.advanceTimersByTimeAsync(100)
    await p
    expect(vi.getTimerCount()).toBe(0)
  })

  it('rejects with TimeoutError once ms elapses', async () => {
    const p = withTimeout(delay(1000, 'never'), 200).catch((e) => e)
    await vi.advanceTimersByTimeAsync(200)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
    expect(err.name).toBe('TimeoutError')
  })

  it('accepts a lazy function that produces the promise', async () => {
    const factory = vi.fn(() => delay(50, 42))
    const p = withTimeout(factory, 1000)
    await vi.advanceTimersByTimeAsync(50)
    await expect(p).resolves.toBe(42)
    expect(factory).toHaveBeenCalledTimes(1)
  })
})

describe('withTimeout — edge cases', () => {
  it('passes an underlying rejection through unchanged (not a TimeoutError)', async () => {
    const boom = new Error('upstream 500')
    const p = withTimeout(delayReject(100, boom), 1000).catch((e) => e)
    await vi.advanceTimersByTimeAsync(100)
    const err = await p
    expect(err).toBe(boom)
    expect(err).not.toBeInstanceOf(TimeoutError)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('uses a custom message on the TimeoutError when provided', async () => {
    const p = withTimeout(delay(1000, 'x'), 200, 'fetch /users timed out').catch((e) => e)
    await vi.advanceTimersByTimeAsync(200)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
    expect(err.message).toBe('fetch /users timed out')
  })

  it('does not fire the timeout when the underlying resolves exactly at the boundary', async () => {
    const p = withTimeout(delay(200, 'edge'), 200)
    await vi.advanceTimersByTimeAsync(200)
    // The resolved value wins the race at the same tick; no leaked timer remains.
    await expect(p).resolves.toBe('edge')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('wraps a non-promise value and resolves with it', async () => {
    const p = withTimeout(Promise.resolve('immediate'), 1000)
    await expect(p).resolves.toBe('immediate')
    await p
    expect(vi.getTimerCount()).toBe(0)
  })
})
