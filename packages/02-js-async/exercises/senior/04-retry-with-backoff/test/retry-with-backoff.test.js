import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RetryError, retry } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

/** fn that fails `failures` times, then resolves with `value`. */
function flaky(failures, value, makeError = (n) => new Error(`failure ${n}`)) {
  let calls = 0
  return vi.fn(() => {
    calls++
    if (calls <= failures) return Promise.reject(makeError(calls))
    return Promise.resolve(value)
  })
}

describe('retry — correctness', () => {
  it('resolves on first success without waiting, fn called once with attempt 1', async () => {
    const fn = vi.fn(() => 'immediate')
    await expect(retry(fn)).resolves.toBe('immediate')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('resolves a plain (non-promise) return value', async () => {
    await expect(retry(() => 99)).resolves.toBe(99)
  })

  it('succeeds after N failures: resolves the value, fn called N+1 times', async () => {
    const fn = flaky(2, 'delivered')
    const p = retry(fn, { retries: 3, baseDelayMs: 100 })
    await vi.advanceTimersByTimeAsync(100 + 200) // both backoff waits
    await expect(p).resolves.toBe('delivered')
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('passes the 1-based attempt number to fn', async () => {
    const seen = []
    const fn = (attempt) => {
      seen.push(attempt)
      if (attempt < 3) throw new Error('again')
      return 'done'
    }
    const p = retry(fn, { retries: 3, baseDelayMs: 100 })
    await vi.advanceTimersByTimeAsync(100 + 200)
    await expect(p).resolves.toBe('done')
    expect(seen).toEqual([1, 2, 3])
  })

  it('treats synchronous throws exactly like rejections', async () => {
    let calls = 0
    const fn = vi.fn(() => {
      calls++
      if (calls === 1) throw new Error('sync throw') // sync
      if (calls === 2) return Promise.reject(new Error('async reject')) // async
      return 'recovered'
    })
    const p = retry(fn, { retries: 3, baseDelayMs: 100 })
    await vi.advanceTimersByTimeAsync(100 + 200)
    await expect(p).resolves.toBe('recovered')
    expect(fn).toHaveBeenCalledTimes(3)
  })
})

describe('retry — backoff schedule (fake-timer, boundary-exact)', () => {
  it('waits the exact exponential sequence 100, 200, 400', async () => {
    const fn = vi.fn(() => Promise.reject(new Error('always down')))
    const caught = retry(fn, { retries: 3 }).catch((e) => e)

    await vi.advanceTimersByTimeAsync(0)
    expect(fn).toHaveBeenCalledTimes(1) // first attempt: no delay

    await vi.advanceTimersByTimeAsync(99)
    expect(fn).toHaveBeenCalledTimes(1) // 99ms: not yet
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(2) // t=100

    await vi.advanceTimersByTimeAsync(199)
    expect(fn).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(3) // t=300 = 100+200

    await vi.advanceTimersByTimeAsync(399)
    expect(fn).toHaveBeenCalledTimes(3)
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(4) // t=700 = 100+200+400

    const error = await caught
    expect(error).toBeInstanceOf(RetryError)
    expect(error.attempts).toBe(4)
  })

  it('uses defaults (retries 3 → 4 attempts, 100/200/400) when options are omitted', async () => {
    const fn = vi.fn(() => Promise.reject(new Error('x')))
    const caught = retry(fn).catch((e) => e)
    await vi.advanceTimersByTimeAsync(100 + 200 + 400)
    const error = await caught
    expect(fn).toHaveBeenCalledTimes(4)
    expect(error).toBeInstanceOf(RetryError)
    expect(error.attempts).toBe(4)
  })

  it('caps delays at maxDelayMs: base 100, factor 10, cap 250 → 100, 250, 250', async () => {
    const onRetry = vi.fn()
    const fn = flaky(Infinity, 'never')
    const caught = retry(fn, {
      retries: 3,
      baseDelayMs: 100,
      factor: 10,
      maxDelayMs: 250,
      onRetry,
    }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(100 + 250 + 250)
    await caught
    expect(fn).toHaveBeenCalledTimes(4)
    expect(onRetry.mock.calls.map((call) => call[2])).toEqual([100, 250, 250])
  })

  it('honors a custom factor and baseDelayMs (base 50, factor 3 → 50, 150)', async () => {
    const onRetry = vi.fn()
    const fn = flaky(Infinity, 'never')
    const caught = retry(fn, { retries: 2, baseDelayMs: 50, factor: 3, onRetry }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(50 + 150)
    await caught
    expect(onRetry.mock.calls.map((c) => c[2])).toEqual([50, 150])
  })
})

describe('retry — jitter injection', () => {
  it('waits jitter(computedDelay, attempt) return value, called with the capped delay', async () => {
    const jitter = vi.fn(() => 5)
    const fn = flaky(1, 'ok')
    const p = retry(fn, { retries: 3, baseDelayMs: 100, jitter })

    await vi.advanceTimersByTimeAsync(4)
    expect(fn).toHaveBeenCalledTimes(1) // jittered delay (5ms) not yet elapsed
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(2)
    await expect(p).resolves.toBe('ok')
    expect(jitter).toHaveBeenCalledTimes(1)
    expect(jitter).toHaveBeenCalledWith(100, 1)
  })

  it('a jitter returning 0 retries on the next tick with no measurable wait', async () => {
    const fn = flaky(1, 'ok')
    const p = retry(fn, { retries: 2, baseDelayMs: 1000, jitter: () => 0 })
    await vi.advanceTimersByTimeAsync(0)
    await expect(p).resolves.toBe('ok')
    expect(fn).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('jitter receives the CAPPED delay (cap applied before jitter)', async () => {
    const jitter = vi.fn((d) => d)
    const fn = flaky(1, 'ok')
    const p = retry(fn, { retries: 2, baseDelayMs: 1000, maxDelayMs: 250, jitter })
    await vi.advanceTimersByTimeAsync(250)
    await expect(p).resolves.toBe('ok')
    expect(jitter).toHaveBeenCalledWith(250, 1) // 1000 capped to 250 before jitter
  })
})

describe('retry — failure classification (shouldRetry / RetryError)', () => {
  it('shouldRetry === false rejects immediately with the underlying error (not RetryError)', async () => {
    const badRequest = new Error('400 Bad Request')
    const fn = vi.fn(() => Promise.reject(badRequest))
    const shouldRetry = vi.fn(() => false)
    await expect(retry(fn, { retries: 5, shouldRetry })).rejects.toBe(badRequest)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(shouldRetry).toHaveBeenCalledWith(badRequest, 1)
    expect(vi.getTimerCount()).toBe(0) // no backoff was ever scheduled
  })

  it('does not call onRetry when shouldRetry vetoes', async () => {
    const onRetry = vi.fn()
    const fn = vi.fn(() => Promise.reject(new Error('nope')))
    await retry(fn, { retries: 5, shouldRetry: () => false, onRetry }).catch(() => {})
    expect(onRetry).not.toHaveBeenCalled()
  })

  it('shouldRetry gets the correct 1-based attempt across attempts', async () => {
    const shouldRetry = vi.fn(() => true)
    const fn = flaky(2, 'ok')
    const p = retry(fn, { retries: 3, baseDelayMs: 100, shouldRetry })
    await vi.advanceTimersByTimeAsync(100 + 200)
    await expect(p).resolves.toBe('ok')
    expect(shouldRetry.mock.calls.map((c) => c[1])).toEqual([1, 2])
  })

  it('retries: 0 makes exactly one attempt and wraps the failure in RetryError (attempts 1)', async () => {
    const boom = new Error('only failure')
    const fn = vi.fn(() => Promise.reject(boom))
    const error = await retry(fn, { retries: 0 }).catch((e) => e)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(error).toBeInstanceOf(RetryError)
    expect(error.attempts).toBe(1)
    expect(error.cause).toBe(boom)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('RetryError carries name, attempts, and the LAST error as cause', async () => {
    const errors = [new Error('first'), new Error('second'), new Error('last')]
    const fn = vi.fn(() => Promise.reject(errors[fn.mock.calls.length - 1]))
    const caught = retry(fn, { retries: 2, baseDelayMs: 100 }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(100 + 200)
    const error = await caught
    expect(error).toBeInstanceOf(Error)
    expect(error).toBeInstanceOf(RetryError)
    expect(error.name).toBe('RetryError')
    expect(error.attempts).toBe(3)
    expect(error.cause).toBe(errors[2]) // the last one, not the first
    expect(error.message).toContain('3')
  })

  it('onRetry fires before each wait — never after the final failure', async () => {
    const onRetry = vi.fn()
    const fn = flaky(Infinity, 'never', (n) => new Error(`err-${n}`))
    const caught = retry(fn, { retries: 2, baseDelayMs: 100, onRetry }).catch((e) => e)
    await vi.advanceTimersByTimeAsync(100 + 200)
    await caught
    expect(fn).toHaveBeenCalledTimes(3)
    expect(onRetry).toHaveBeenCalledTimes(2) // NOT called for the exhausting failure
    expect(onRetry.mock.calls[0]).toEqual([expect.objectContaining({ message: 'err-1' }), 1, 100])
    expect(onRetry.mock.calls[1]).toEqual([expect.objectContaining({ message: 'err-2' }), 2, 200])
  })
})

describe('retry — abort & timer cleanup', () => {
  it('a pre-aborted signal rejects with signal.reason without ever calling fn', async () => {
    const reason = new Error('shutdown before start')
    const controller = new AbortController()
    controller.abort(reason)
    const fn = vi.fn(() => 'never runs')
    await expect(retry(fn, { signal: controller.signal })).rejects.toBe(reason)
    expect(fn).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('aborting mid-wait rejects promptly with signal.reason and clears the pending timer', async () => {
    const reason = new Error('shutdown mid-backoff')
    const controller = new AbortController()
    const fn = vi.fn(() => Promise.reject(new Error('down')))
    const caught = retry(fn, { retries: 3, baseDelayMs: 100, signal: controller.signal }).catch(
      (e) => e,
    )

    await vi.advanceTimersByTimeAsync(0) // first attempt failed, backoff scheduled
    expect(fn).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(1)

    controller.abort(reason)
    expect(await caught).toBe(reason) // prompt: no timer advance needed
    expect(vi.getTimerCount()).toBe(0) // the backoff timer was cleaned up
    expect(fn).toHaveBeenCalledTimes(1) // no further attempts
  })

  it('a provided but un-aborted signal does not interfere; timers stay clean on success', async () => {
    const controller = new AbortController()
    const fn = flaky(1, 'ok')
    const p = retry(fn, { retries: 2, baseDelayMs: 100, signal: controller.signal })
    await vi.advanceTimersByTimeAsync(100)
    await expect(p).resolves.toBe('ok')
    expect(vi.getTimerCount()).toBe(0) // timer path removed its abort listener and settled
  })
})
