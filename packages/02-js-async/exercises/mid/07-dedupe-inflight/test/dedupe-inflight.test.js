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

describe('singleFlight — in-flight sharing', () => {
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

  it('a burst of many same-key callers all share the one promise and value', async () => {
    const fn = vi.fn((k) => delay(10, `value:${k}`))
    const wrapped = singleFlight(fn)
    const ps = Array.from({ length: 5 }, () => wrapped('a'))
    // Every caller received the exact same promise object.
    expect(new Set(ps).size).toBe(1)
    expect(fn).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(10)
    await expect(Promise.all(ps)).resolves.toEqual(Array(5).fill('value:a'))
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

  it('passes every argument to keyFn (not just the first)', async () => {
    const keyFn = vi.fn((a, b) => `${a}:${b}`)
    const fn = vi.fn((a, b) => delay(10, `${a}-${b}`))
    const wrapped = singleFlight(fn, keyFn)
    const p1 = wrapped('x', 1)
    const p2 = wrapped('x', 1)
    const p3 = wrapped('x', 2) // same first arg, different composite key
    expect(keyFn).toHaveBeenCalledWith('x', 1)
    expect(p1).toBe(p2)
    expect(p3).not.toBe(p1)
    expect(fn).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(10)
    await expect(p1).resolves.toBe('x-1')
    await expect(p3).resolves.toBe('x-2')
  })
})

describe('singleFlight — the window closes on settle', () => {
  it('sequential calls (after settle) re-invoke fn', async () => {
    const fn = vi.fn(async (k) => `value:${k}`)
    const wrapped = singleFlight(fn)
    await expect(wrapped('a')).resolves.toBe('value:a')
    await expect(wrapped('a')).resolves.toBe('value:a')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('a call after settle returns a fresh promise identity', async () => {
    const fn = vi.fn(async (k) => `value:${k}`)
    const wrapped = singleFlight(fn)
    const p1 = wrapped('a')
    await expect(p1).resolves.toBe('value:a')
    const p2 = wrapped('a')
    expect(p2).not.toBe(p1)
    await expect(p2).resolves.toBe('value:a')
  })
})

describe('singleFlight — rejection policy', () => {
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

describe('singleFlight — defined behavior for tricky keys', () => {
  it('dedupes on a falsy key (0)', async () => {
    const fn = vi.fn((k) => delay(10, `value:${k}`))
    const wrapped = singleFlight(fn)
    const p1 = wrapped(0)
    const p2 = wrapped(0)
    expect(p1).toBe(p2)
    expect(fn).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(10)
    await expect(p1).resolves.toBe('value:0')
  })

  it('dedupes concurrent no-argument calls (undefined key)', async () => {
    const fn = vi.fn(() => delay(10, 'v'))
    const wrapped = singleFlight(fn)
    const p1 = wrapped()
    const p2 = wrapped()
    expect(p1).toBe(p2)
    expect(fn).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(10)
    await expect(p1).resolves.toBe('v')
  })
})

describe('singleFlight — quality', () => {
  it('collapses each independent burst on its own (one fn call per burst)', async () => {
    const fn = vi.fn((k) => delay(10, k))
    const wrapped = singleFlight(fn)

    const a1 = wrapped('x')
    const a2 = wrapped('x')
    await vi.advanceTimersByTimeAsync(10) // burst 1 settles, window closes

    const b1 = wrapped('x')
    const b2 = wrapped('x')
    await vi.advanceTimersByTimeAsync(10) // burst 2 is a fresh invocation

    expect(a1).toBe(a2)
    expect(b1).toBe(b2)
    expect(b1).not.toBe(a1)
    expect(fn).toHaveBeenCalledTimes(2)
    await expect(Promise.all([a1, a2, b1, b2])).resolves.toEqual([
      'x',
      'x',
      'x',
      'x',
    ])
  })
})
