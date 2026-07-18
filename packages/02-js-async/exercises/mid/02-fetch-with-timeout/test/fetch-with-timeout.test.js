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

describe('withTimeout — correctness', () => {
  it('resolves with the underlying value when it settles before the timeout', async () => {
    const p = withTimeout(delay(100, 'ok'), 1000)
    await vi.advanceTimersByTimeAsync(100)
    await expect(p).resolves.toBe('ok')
  })

  it('rejects with a TimeoutError once ms elapses (name === "TimeoutError")', async () => {
    const p = withTimeout(delay(1000, 'never'), 200).catch((e) => e)
    await vi.advanceTimersByTimeAsync(200)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
    expect(err).toBeInstanceOf(Error)
    expect(err.name).toBe('TimeoutError')
  })

  it('accepts a lazy factory and calls it exactly once', async () => {
    const factory = vi.fn(() => delay(50, 42))
    const p = withTimeout(factory, 1000)
    await vi.advanceTimersByTimeAsync(50)
    await expect(p).resolves.toBe(42)
    expect(factory).toHaveBeenCalledTimes(1)
  })
})

describe('withTimeout — timer cleanup (no leaks)', () => {
  it('clears the timeout timer once the underlying promise wins', async () => {
    const p = withTimeout(delay(100, 'ok'), 1000)
    await vi.advanceTimersByTimeAsync(100)
    await p
    expect(vi.getTimerCount()).toBe(0)
  })

  it('clears the timeout timer when the underlying rejects', async () => {
    const boom = new Error('upstream 500')
    const p = withTimeout(delayReject(100, boom), 1000).catch((e) => e)
    await vi.advanceTimersByTimeAsync(100)
    await p
    expect(vi.getTimerCount()).toBe(0)
  })

  it('resolves at the exact boundary without leaking the timeout timer', async () => {
    const p = withTimeout(delay(200, 'edge'), 200)
    await vi.advanceTimersByTimeAsync(200)
    // The resolved value wins the race at the same tick; no leaked timer remains.
    await expect(p).resolves.toBe('edge')
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('withTimeout — defined behavior for tricky inputs', () => {
  it('passes an underlying rejection through unchanged (not a TimeoutError)', async () => {
    const boom = new Error('upstream 500')
    const p = withTimeout(delayReject(100, boom), 1000).catch((e) => e)
    await vi.advanceTimersByTimeAsync(100)
    const err = await p
    expect(err).toBe(boom)
    expect(err).not.toBeInstanceOf(TimeoutError)
  })

  it('uses a custom message on the TimeoutError when provided', async () => {
    const p = withTimeout(delay(1000, 'x'), 200, 'fetch /users timed out').catch((e) => e)
    await vi.advanceTimersByTimeAsync(200)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
    expect(err.message).toBe('fetch /users timed out')
  })

  it('honors an empty-string custom message (?? default, not ||)', async () => {
    const p = withTimeout(delay(1000, 'x'), 200, '').catch((e) => e)
    await vi.advanceTimersByTimeAsync(200)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
    expect(err.message).toBe('')
  })

  it('falls back to a sensible default message when none is provided', async () => {
    const p = withTimeout(delay(1000, 'x'), 200).catch((e) => e)
    await vi.advanceTimersByTimeAsync(200)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
    expect(err.message).toMatch(/timed out/i)
    expect(err.message.length).toBeGreaterThan(0)
  })

  it('accepts a genuine non-promise value and resolves with it', async () => {
    await expect(withTimeout('immediate', 1000)).resolves.toBe('immediate')
    const p = withTimeout(42, 1000)
    await expect(p).resolves.toBe(42)
    await p
    expect(vi.getTimerCount()).toBe(0)
  })

  it('accepts a factory that returns a plain (non-promise) value', async () => {
    await expect(withTimeout(() => 'sync', 1000)).resolves.toBe('sync')
  })

  it('times out on the next tick when ms is 0', async () => {
    const p = withTimeout(delay(1000, 'never'), 0).catch((e) => e)
    await vi.advanceTimersByTimeAsync(0)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
  })
})

describe('withTimeout — ordering & unhandled-rejection safety', () => {
  it('swallows a late underlying rejection that settles after the timeout won', async () => {
    const p = withTimeout(delayReject(1000, new Error('late upstream')), 200).catch((e) => e)
    await vi.advanceTimersByTimeAsync(200)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
    // Flush the underlying's late rejection; the race must swallow it (no unhandled rejection).
    await vi.advanceTimersByTimeAsync(1000)
    expect(vi.getTimerCount()).toBe(0)
  })
})
