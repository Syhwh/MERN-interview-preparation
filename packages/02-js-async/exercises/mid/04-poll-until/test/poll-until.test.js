import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TimeoutError, pollUntil } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('pollUntil — correctness', () => {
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

  it('polls on a fixed cadence: one call immediately, then one per intervalMs', async () => {
    const fn = vi.fn(() => false)
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 10_000 }).catch((e) => e)
    expect(fn).toHaveBeenCalledTimes(1) // immediate, no initial wait
    await vi.advanceTimersByTimeAsync(100)
    expect(fn).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(200)
    expect(fn).toHaveBeenCalledTimes(4)
    await vi.advanceTimersByTimeAsync(10_000)
    await p
    expect(vi.getTimerCount()).toBe(0)
  })

  it('uses default options when none are provided', async () => {
    const fn = vi.fn(() => 'immediate')
    await expect(pollUntil(fn)).resolves.toBe('immediate')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('pollUntil — defined behavior for tricky inputs', () => {
  it('treats every falsy-but-defined value (0, "", null, false, undefined) as "keep polling"', async () => {
    const falsy = [0, '', null, false, undefined]
    let i = 0
    const fn = vi.fn(() => (i < falsy.length ? falsy[i++] : 'truthy'))
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 10_000 })
    await vi.advanceTimersByTimeAsync(500)
    await expect(p).resolves.toBe('truthy')
    expect(fn).toHaveBeenCalledTimes(falsy.length + 1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('resolves with a truthy object value', async () => {
    const value = { status: 'running' }
    const fn = vi.fn(() => value)
    await expect(pollUntil(fn, { intervalMs: 50, timeoutMs: 1000 })).resolves.toBe(value)
  })
})

describe('pollUntil — timeout & cleanup', () => {
  it('rejects with a TimeoutError after timeoutMs when never truthy', async () => {
    const fn = vi.fn(() => false)
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 250 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(250)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
    expect(err).toBeInstanceOf(Error)
    expect(err.name).toBe('TimeoutError')
    expect(vi.getTimerCount()).toBe(0) // no leaked interval timer
  })

  it('rejects when fn throws synchronously and clears all timers', async () => {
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

  it('rejects when an async fn rejects and clears all timers', async () => {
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

  it('rejects when fn throws on a later poll (not just the first)', async () => {
    const boom = new Error('failed on 2nd poll')
    let calls = 0
    const fn = vi.fn(() => {
      calls++
      if (calls === 2) throw boom
      return false
    })
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 1000 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(100)
    const err = await p
    expect(err).toBe(boom)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('pollUntil — deadline/poll race', () => {
  it('drops a late fn() resolution that arrives after the deadline already fired', async () => {
    // fn's promise resolves at t=500, but the deadline is 250 — the deadline must win,
    // and the late truthy resolution must not double-settle or leave a timer pending.
    const fn = vi.fn(() => new Promise((resolve) => setTimeout(() => resolve('late'), 500)))
    const p = pollUntil(fn, { intervalMs: 100, timeoutMs: 250 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(250)
    await vi.advanceTimersByTimeAsync(500)
    const err = await p
    expect(err).toBeInstanceOf(TimeoutError)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})
