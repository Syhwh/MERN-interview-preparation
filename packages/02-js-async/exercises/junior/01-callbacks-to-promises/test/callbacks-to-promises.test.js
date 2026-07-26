import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  findFunction,
  loadSelectedImplementation,
  returnsFunctionConstructingPromise,
  usesNodeUtilPromisify,
} from '#source-policy'
import { promisify, wait } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('wait', () => {
  it('returns a promise', async () => {
    const p = wait(10)
    expect(typeof p.then).toBe('function')
    await vi.advanceTimersByTimeAsync(10)
    await p // drain so no timer leaks
    expect(vi.getTimerCount()).toBe(0)
  })

  it('fulfills with undefined', async () => {
    const p = wait(10)
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toBeUndefined()
  })

  it('resolves only after ms milliseconds have passed', async () => {
    let settled = false
    const p = wait(100).then(() => {
      settled = true
    })
    await vi.advanceTimersByTimeAsync(99)
    expect(settled).toBe(false) // one tick short — still pending
    await vi.advanceTimersByTimeAsync(1)
    await p
    expect(settled).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('each call is independent — shorter delays resolve first', async () => {
    const order = []
    const a = wait(30).then(() => order.push('a'))
    const b = wait(10).then(() => order.push('b'))
    await vi.advanceTimersByTimeAsync(30)
    await Promise.all([a, b])
    expect(order).toEqual(['b', 'a'])
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('promisify', () => {
  it('resolves with the result when the callback gets no error', async () => {
    const getValue = (cb) => cb(null, 42)
    await expect(promisify(getValue)()).resolves.toBe(42)
  })

  it('resolves with several different result values', async () => {
    await expect(promisify((cb) => cb(null, 'hello'))()).resolves.toBe('hello')
    await expect(promisify((cb) => cb(null, 0))()).resolves.toBe(0)
    await expect(promisify((cb) => cb(null, null))()).resolves.toBe(null)
  })

  it('rejects with the error when the callback gets a truthy error', async () => {
    const boom = new Error('failed')
    await expect(promisify((cb) => cb(boom))()).rejects.toBe(boom)
  })

  it('rejects with a truthy non-Error reason by identity', async () => {
    const reason = { code: 'E_CALLBACK' }
    await expect(promisify((cb) => cb(reason))()).rejects.toBe(reason)
  })

  it('works with an asynchronous callback (fake timers)', async () => {
    const later = (cb) => {
      setTimeout(() => cb(null, 'done'), 50)
    }
    const p = promisify(later)()
    await vi.advanceTimersByTimeAsync(50)
    await expect(p).resolves.toBe('done')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('returns a function that returns a promise', async () => {
    const wrapped = promisify((cb) => cb(null, 1))
    expect(typeof wrapped).toBe('function')
    const p = wrapped()
    expect(typeof p.then).toBe('function')
    await expect(p).resolves.toBe(1)
  })

  it('does not call fn until the wrapper is invoked', () => {
    const fn = vi.fn((cb) => cb(null, 'x'))
    const wrapped = promisify(fn)
    expect(fn).not.toHaveBeenCalled()
    wrapped()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('starts a fresh invocation and promise on every wrapper call', async () => {
    let invocation = 0
    const wrapped = promisify((cb) => {
      invocation += 1
      cb(null, { invocation })
    })

    const firstPromise = wrapped()
    const secondPromise = wrapped()
    expect(firstPromise).not.toBe(secondPromise)
    await expect(firstPromise).resolves.toEqual({ invocation: 1 })
    await expect(secondPromise).resolves.toEqual({ invocation: 2 })
    expect(invocation).toBe(2)
  })

  it('throws a TypeError synchronously when fn is not a function', () => {
    expect(() => promisify(null)).toThrow(TypeError)
    expect(() => promisify(42)).toThrow(TypeError)
    expect(() => promisify()).toThrow(TypeError)
  })
})

describe('required promisify technique', () => {
  const { sourceFile } = loadSelectedImplementation(import.meta.url)

  it('constructs a fresh Promise in the returned wrapper', () => {
    expect(
      returnsFunctionConstructingPromise(findFunction(sourceFile, 'promisify')),
      'promisify must return a wrapper that directly constructs and returns a Promise',
    ).toBe(true)
  })

  it('does not import or delegate to Node util.promisify', () => {
    expect(
      usesNodeUtilPromisify(sourceFile),
      'promisify must be implemented directly without node:util promisify',
    ).toBe(false)
  })
})
