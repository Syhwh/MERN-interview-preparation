import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { singleFlight } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

/** Resolve with `value` after `ms` fake milliseconds. */
function delay(ms, value) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

/** Reject with `err` after `ms` fake milliseconds. */
function delayReject(ms, err) {
  return new Promise((_resolve, reject) => setTimeout(() => reject(err), ms))
}

describe('singleFlight — normal cases', () => {
  it('two concurrent same-key calls share one in-flight promise (fn invoked once)', async () => {
    const fn = vi.fn((k) => delay(10, `value:${k}`))
    const wrapped = singleFlight(fn)
    const p1 = wrapped('a')
    const p2 = wrapped('a')
    expect(p1).toBe(p2)
    expect(fn).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(10)
    await expect(p1).resolves.toBe('value:a')
    await expect(p2).resolves.toBe('value:a')
  })

  it('sequential calls (after settle) re-invoke fn', async () => {
    const fn = vi.fn(async (k) => `value:${k}`)
    const wrapped = singleFlight(fn)
    await expect(wrapped('a')).resolves.toBe('value:a')
    await expect(wrapped('a')).resolves.toBe('value:a')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('different keys run independently and concurrently', async () => {
    const fn = vi.fn((k) => delay(10, `value:${k}`))
    const wrapped = singleFlight(fn)
    const pa = wrapped('a')
    const pb = wrapped('b')
    expect(pa).not.toBe(pb)
    expect(fn).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(10)
    await expect(pa).resolves.toBe('value:a')
    await expect(pb).resolves.toBe('value:b')
  })

  it('supports a custom keyFn', async () => {
    const fn = vi.fn((obj) => delay(10, obj.id))
    const wrapped = singleFlight(fn, (obj) => obj.id)
    const p1 = wrapped({ id: 1, name: 'a' })
    const p2 = wrapped({ id: 1, name: 'b' }) // different object, same key
    expect(p1).toBe(p2)
    expect(fn).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(10)
    await expect(p1).resolves.toBe(1)
  })
})

describe('singleFlight — edge cases', () => {
  it('does not cache rejections — the next call retries', async () => {
    let calls = 0
    const fn = vi.fn(async () => {
      calls++
      throw new Error(`fail-${calls}`)
    })
    const wrapped = singleFlight(fn)
    await expect(wrapped('a')).rejects.toThrow('fail-1')
    await expect(wrapped('a')).rejects.toThrow('fail-2')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('concurrent same-key callers all observe the same rejection', async () => {
    const fn = vi.fn(() => delayReject(10, new Error('down')))
    const wrapped = singleFlight(fn)
    const p1 = wrapped('a').catch((e) => e)
    const p2 = wrapped('a').catch((e) => e)
    expect(fn).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(10)
    const [e1, e2] = await Promise.all([p1, p2])
    expect(e1).toBe(e2)
    expect(e1.message).toBe('down')
  })

  it('clears the entry after settle even for a synchronous throw', async () => {
    let calls = 0
    const fn = vi.fn(() => {
      calls++
      throw new Error(`sync-${calls}`)
    })
    const wrapped = singleFlight(fn)
    await expect(wrapped('a')).rejects.toThrow('sync-1')
    await expect(wrapped('a')).rejects.toThrow('sync-2')
    expect(fn).toHaveBeenCalledTimes(2)
  })
})
