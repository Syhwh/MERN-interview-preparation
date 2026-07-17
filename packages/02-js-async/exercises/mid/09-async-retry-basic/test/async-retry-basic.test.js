import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { retry } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('retry — normal cases', () => {
  it('resolves on the first attempt without waiting', async () => {
    const fn = vi.fn(() => 'immediate')
    const p = retry(fn)
    await expect(p).resolves.toBe('immediate')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('succeeds on the 2nd attempt: fn called twice after one delay', async () => {
    const fn = vi.fn((attempt) => {
      if (attempt === 1) throw new Error('first failed')
      return 'recovered'
    })
    const p = retry(fn, { attempts: 3, delayMs: 100 })
    await vi.advanceTimersByTimeAsync(100)
    await expect(p).resolves.toBe('recovered')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('passes the 1-based attempt number to fn', async () => {
    const seen = []
    const fn = (attempt) => {
      seen.push(attempt)
      if (attempt < 3) throw new Error('again')
      return 'done'
    }
    const p = retry(fn, { attempts: 3, delayMs: 100 })
    await vi.advanceTimersByTimeAsync(200)
    await expect(p).resolves.toBe('done')
    expect(seen).toEqual([1, 2, 3])
  })

  it('waits exactly delayMs between attempts (boundary-exact)', async () => {
    const fn = vi.fn(() => Promise.reject(new Error('down')))
    const caught = retry(fn, { attempts: 3, delayMs: 100 }).catch((e) => e)

    await vi.advanceTimersByTimeAsync(0)
    expect(fn).toHaveBeenCalledTimes(1) // first attempt: no delay

    await vi.advanceTimersByTimeAsync(99)
    expect(fn).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(2) // t=100

    await vi.advanceTimersByTimeAsync(99)
    expect(fn).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(3) // t=200

    await caught
  })
})

describe('retry — edge cases', () => {
  it('rejects with the LAST error after exhausting all attempts', async () => {
    const fn = vi.fn((n) => Promise.reject(new Error(`err-${n}`)))
    const caught = retry(fn, { attempts: 3, delayMs: 100 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(200)
    const err = await caught
    expect(err.message).toBe('err-3')
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('attempts: 1 makes a single try with no delay', async () => {
    const fn = vi.fn(() => Promise.reject(new Error('only failure')))
    const caught = retry(fn, { attempts: 1, delayMs: 100 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(0)
    const err = await caught
    expect(fn).toHaveBeenCalledTimes(1)
    expect(err.message).toBe('only failure')
    expect(vi.getTimerCount()).toBe(0) // no delay was ever scheduled
  })

  it('treats a synchronous throw the same as a rejection', async () => {
    let calls = 0
    const fn = vi.fn(() => {
      calls++
      if (calls === 1) throw new Error('sync throw')
      if (calls === 2) return Promise.reject(new Error('async reject'))
      return 'recovered'
    })
    const p = retry(fn, { attempts: 3, delayMs: 100 })
    await vi.advanceTimersByTimeAsync(200)
    await expect(p).resolves.toBe('recovered')
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('does not wait a trailing delay after the final failed attempt', async () => {
    const fn = vi.fn(() => Promise.reject(new Error('down')))
    const caught = retry(fn, { attempts: 2, delayMs: 100 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(100) // only ONE inter-attempt delay for 2 attempts
    await caught
    expect(fn).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('throws synchronously on an invalid attempts value', () => {
    expect(() => retry(() => 1, { attempts: 0 })).toThrow(RangeError)
    expect(() => retry(() => 1, { attempts: -3 })).toThrow(RangeError)
  })
})
