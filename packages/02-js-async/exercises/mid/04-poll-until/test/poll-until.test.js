import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TimeoutError, pollUntil } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('pollUntil — normal cases', () => {
  it('resolves immediately when fn is already truthy on the first poll (no wait)', async () => {
    const fn = vi.fn(() => 'ready')
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 1000 })
    await expect(p).resolves.toBe('ready')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0) // deadline cleared, nothing pending
  })

  it('resolves with the value once fn returns truthy on the 3rd poll', async () => {
    let calls = 0
    const fn = vi.fn(() => {
      calls++
      return calls === 3 ? 'done' : false
    })
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 1000 })
    await vi.advanceTimersByTimeAsync(200)
    await expect(p).resolves.toBe('done')
    expect(fn).toHaveBeenCalledTimes(3)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('supports an async fn', async () => {
    let calls = 0
    const fn = vi.fn(async () => {
      calls++
      return calls >= 2 ? { ok: true } : null
    })
    const p = pollUntil(fn, { intervalMs: 50, timeoutMs: 1000 })
    await vi.advanceTimersByTimeAsync(50)
    await expect(p).resolves.toEqual({ ok: true })
    expect(fn).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('pollUntil — edge cases', () => {
  it('rejects with a TimeoutError after timeoutMs when never truthy', async () => {
    const fn = vi.fn(() => false)
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 250 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(250)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
    expect(err.name).toBe('TimeoutError')
    expect(vi.getTimerCount()).toBe(0) // no leaked interval timer
  })

  it('rejects when fn throws synchronously', async () => {
    const boom = new Error('probe failed')
    const fn = vi.fn(() => {
      throw boom
    })
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 1000 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(0)
    const err = await p
    expect(err).toBe(boom)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('rejects when an async fn rejects', async () => {
    const boom = new Error('async probe failed')
    const fn = vi.fn(async () => {
      throw boom
    })
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 1000 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(0)
    const err = await p
    expect(err).toBe(boom)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('treats a falsy-but-defined value (0) as "keep polling"', async () => {
    let calls = 0
    const fn = vi.fn(() => {
      calls++
      return calls < 3 ? 0 : 7
    })
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 1000 })
    await vi.advanceTimersByTimeAsync(200)
    await expect(p).resolves.toBe(7)
    expect(fn).toHaveBeenCalledTimes(3)
  })
})
