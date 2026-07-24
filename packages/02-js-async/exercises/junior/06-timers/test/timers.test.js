import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { delay, pollOnce, timeout } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('delay', () => {
  it('returns a promise that resolves to undefined after ms', async () => {
    const p = delay(10)
    expect(typeof p.then).toBe('function')
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('resolves only after ms milliseconds have passed', async () => {
    let done = false
    const p = delay(100).then(() => {
      done = true
    })
    await vi.advanceTimersByTimeAsync(99)
    expect(done).toBe(false) // one tick short — still pending
    await vi.advanceTimersByTimeAsync(1)
    await p
    expect(done).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('each call is independent — a shorter delay resolves first', async () => {
    const order = []
    const a = delay(30).then(() => order.push('a'))
    const b = delay(10).then(() => order.push('b'))
    await vi.advanceTimersByTimeAsync(30)
    await Promise.all([a, b])
    expect(order).toEqual(['b', 'a'])
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('timeout', () => {
  it('resolves with the value when the promise is faster than ms', async () => {
    const fast = delay(50).then(() => 'value')
    const p = timeout(fast, 100)
    await vi.advanceTimersByTimeAsync(50)
    await expect(p).resolves.toBe('value')
    expect(vi.getTimerCount()).toBe(0) // the losing timeout timer was cleared
  })

  it('rejects with Error("timeout") when the promise is slower than ms', async () => {
    const slow = delay(500).then(() => 'never seen')
    const p = timeout(slow, 100).catch((e) => e)
    await vi.advanceTimersByTimeAsync(100)
    const err = await p
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('timeout')
    await vi.advanceTimersByTimeAsync(500) // drain the still-pending slow timer
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not reject before ms has fully elapsed', async () => {
    const slow = delay(1000)
    let settled = false
    const p = timeout(slow, 200).then(
      () => {
        settled = true
      },
      () => {
        settled = true
      },
    )
    await vi.advanceTimersByTimeAsync(199)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await p
    expect(settled).toBe(true)
    await vi.advanceTimersByTimeAsync(1000) // drain the orphaned slow timer
    expect(vi.getTimerCount()).toBe(0)
  })

  it('propagates the promise\'s own rejection when it rejects before the timeout', async () => {
    const boom = new Error('inner')
    const failing = delay(30).then(() => {
      throw boom
    })
    const p = timeout(failing, 100).catch((e) => e)
    await vi.advanceTimersByTimeAsync(30)
    const err = await p
    expect(err).toBe(boom) // the race gives us the promise's rejection, not 'timeout'
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('pollOnce', () => {
  it("resolves with check()'s result after ms", async () => {
    const check = vi.fn(() => 'ready')
    const p = pollOnce(check, 100)
    expect(check).not.toHaveBeenCalled() // nothing runs before the delay
    await vi.advanceTimersByTimeAsync(100)
    await expect(p).resolves.toBe('ready')
    expect(check).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not call check until ms has elapsed', async () => {
    const check = vi.fn(() => true)
    pollOnce(check, 100)
    await vi.advanceTimersByTimeAsync(99)
    expect(check).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(check).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('resolves with whatever check returns, including falsy values', async () => {
    const p = pollOnce(() => 0, 10)
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })
})
