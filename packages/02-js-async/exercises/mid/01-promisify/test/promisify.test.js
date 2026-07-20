import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { promisify, promisifyAll } from '../src/index.js'

describe('promisify', () => {
  describe('correctness', () => {
    it('resolves with the single result on success', async () => {
      const readValue = (key, cb) => cb(null, `value:${key}`)
      await expect(promisify(readValue)('a')).resolves.toBe('value:a')
    })

    it('forwards every argument before the appended callback', async () => {
      const add = (a, b, c, cb) => cb(null, a + b + c)
      await expect(promisify(add)(1, 2, 3)).resolves.toBe(6)
    })

    it('rejects with the error when the callback receives a truthy error', async () => {
      const boom = new Error('disk failure')
      const readValue = (_key, cb) => cb(boom)
      await expect(promisify(readValue)('a')).rejects.toBe(boom)
    })

    it('preserves `this` binding to the wrapped function', async () => {
      const api = {
        base: 100,
        offset(n, cb) {
          cb(null, this.base + n)
        },
      }
      api.offsetAsync = promisify(api.offset)
      await expect(api.offsetAsync(5)).resolves.toBe(105)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('resolves with undefined when the callback passes no result', async () => {
      const done = (cb) => cb(null)
      await expect(promisify(done)()).resolves.toBeUndefined()
    })

    it('treats a falsy error (0, null, "", false) as success and resolves the result', async () => {
      await expect(promisify((cb) => cb(0, 'zero'))()).resolves.toBe('zero')
      await expect(promisify((cb) => cb(null, 'null'))()).resolves.toBe('null')
      await expect(promisify((cb) => cb('', 'empty'))()).resolves.toBe('empty')
      await expect(promisify((cb) => cb(false, 'false'))()).resolves.toBe('false')
    })

    it('rejects with a non-Error truthy value passed as the error', async () => {
      await expect(promisify((cb) => cb('string error'))()).rejects.toBe('string error')
    })

    it('uses only the first result value after the error (Node convention)', async () => {
      const multi = (cb) => cb(null, 'first', 'second', 'third')
      await expect(promisify(multi)()).resolves.toBe('first')
    })

    it('ignores the result when the error is truthy', async () => {
      const boom = new Error('failed')
      await expect(promisify((cb) => cb(boom, 'ignored'))()).rejects.toBe(boom)
    })
  })

  describe('input validation', () => {
    it('throws a TypeError synchronously when given a non-function', () => {
      expect(() => promisify(42)).toThrow(TypeError)
      expect(() => promisify(null)).toThrow(TypeError)
      expect(() => promisify(undefined)).toThrow(TypeError)
      expect(() => promisify({})).toThrow(TypeError)
    })
  })

  describe('quality', () => {
    it('returns a fresh, independent promise on every call', async () => {
      const wrapped = promisify((key, cb) => cb(null, key))
      const p1 = wrapped('a')
      const p2 = wrapped('b')
      expect(p1).not.toBe(p2)
      await expect(p1).resolves.toBe('a')
      await expect(p2).resolves.toBe('b')
    })

    it('settles once even if the callback is invoked more than once', async () => {
      const twice = (cb) => {
        cb(null, 'first')
        cb(null, 'second')
      }
      await expect(promisify(twice)()).resolves.toBe('first')
    })
  })

  describe('asynchronous callback timing', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('resolves after a deferred (setTimeout) callback fires', async () => {
      const deferred = (cb) => setTimeout(() => cb(null, 'later'), 100)
      const p = promisify(deferred)()
      await vi.advanceTimersByTimeAsync(100)
      await expect(p).resolves.toBe('later')
      expect(vi.getTimerCount()).toBe(0)
    })
  })
})

describe('promisifyAll', () => {
  describe('correctness', () => {
    it('adds a <name>Async twin for every function property', async () => {
      const api = {
        read: (key, cb) => cb(null, `read:${key}`),
        write: (key, value, cb) => cb(null, `${key}=${value}`),
      }
      const wrapped = promisifyAll(api)
      expect(typeof wrapped.readAsync).toBe('function')
      expect(typeof wrapped.writeAsync).toBe('function')
      await expect(wrapped.readAsync('x')).resolves.toBe('read:x')
      await expect(wrapped.writeAsync('x', '1')).resolves.toBe('x=1')
    })

    it('carries over the original methods untouched (same reference)', () => {
      const read = (key, cb) => cb(null, key)
      const wrapped = promisifyAll({ read })
      expect(wrapped.read).toBe(read)
    })

    it('rejection from a callback rejects the Async twin', async () => {
      const boom = new Error('nope')
      const wrapped = promisifyAll({ read: (_k, cb) => cb(boom) })
      await expect(wrapped.readAsync('x')).rejects.toBe(boom)
    })

    it('preserves `this` when the Async twin is called on the returned object', async () => {
      const api = {
        base: 10,
        add(n, cb) {
          cb(null, this.base + n)
        },
      }
      const wrapped = promisifyAll(api)
      await expect(wrapped.addAsync(5)).resolves.toBe(15)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('leaves non-function properties untouched and adds no Async twin for them', () => {
      const api = { name: 'db', maxConns: 5, ping: (cb) => cb(null, 'pong') }
      const wrapped = promisifyAll(api)
      expect(wrapped.name).toBe('db')
      expect(wrapped.maxConns).toBe(5)
      expect(wrapped.nameAsync).toBeUndefined()
      expect(wrapped.maxConnsAsync).toBeUndefined()
      expect(typeof wrapped.pingAsync).toBe('function')
    })

    it('adds no twins when the source has no function properties', () => {
      const wrapped = promisifyAll({ a: 1, b: 'two' })
      expect(wrapped.a).toBe(1)
      expect(wrapped.b).toBe('two')
      expect(wrapped.aAsync).toBeUndefined()
      expect(wrapped.bAsync).toBeUndefined()
    })
  })

  describe('input validation', () => {
    it('throws a TypeError on a non-object input', () => {
      expect(() => promisifyAll(null)).toThrow(TypeError)
      expect(() => promisifyAll(42)).toThrow(TypeError)
      expect(() => promisifyAll(undefined)).toThrow(TypeError)
    })
  })

  describe('purity', () => {
    it('does not mutate the source object', () => {
      const api = { read: (cb) => cb(null, 1) }
      const before = Object.keys(api)
      promisifyAll(api)
      expect(Object.keys(api)).toEqual(before)
      expect(api.readAsync).toBeUndefined()
    })

    it('works on a deeply frozen source without mutating it', async () => {
      const api = deepFreeze({ read: (key, cb) => cb(null, `v:${key}`) })
      const wrapped = promisifyAll(api)
      await expect(wrapped.readAsync('k')).resolves.toBe('v:k')
      expect(api.readAsync).toBeUndefined()
    })
  })
})
