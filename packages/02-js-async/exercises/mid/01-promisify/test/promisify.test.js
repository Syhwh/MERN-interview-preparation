import { describe, expect, it, vi } from 'vitest'
import { promisify, promisifyAll } from '../src/index.js'

describe('promisify — normal cases', () => {
  it('resolves with the single result on success', async () => {
    const readValue = (key, cb) => cb(null, `value:${key}`)
    const readValueAsync = promisify(readValue)
    await expect(readValueAsync('a')).resolves.toBe('value:a')
  })

  it('rejects with the error when the callback receives a truthy error', async () => {
    const boom = new Error('disk failure')
    const readValue = (_key, cb) => cb(boom)
    const readValueAsync = promisify(readValue)
    await expect(readValueAsync('a')).rejects.toBe(boom)
  })

  it('forwards all arguments before the appended callback', async () => {
    const add = (a, b, c, cb) => cb(null, a + b + c)
    const addAsync = promisify(add)
    await expect(addAsync(1, 2, 3)).resolves.toBe(6)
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

describe('promisify — edge cases', () => {
  it('throws synchronously when given a non-function', () => {
    expect(() => promisify(42)).toThrow(TypeError)
    expect(() => promisify(null)).toThrow(TypeError)
  })

  it('resolves with undefined when the callback passes no result', async () => {
    const done = (cb) => cb(null)
    const doneAsync = promisify(done)
    await expect(doneAsync()).resolves.toBeUndefined()
  })

  it('rejects with a non-Error truthy value passed as the error', async () => {
    const fn = (cb) => cb('string error')
    const wrapped = promisify(fn)
    await expect(wrapped()).rejects.toBe('string error')
  })
})

describe('promisifyAll — normal cases', () => {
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

  it('carries over the original methods untouched', () => {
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

describe('promisifyAll — edge cases', () => {
  it('leaves non-function properties untouched and adds no Async twin for them', () => {
    const api = { name: 'db', maxConns: 5, ping: (cb) => cb(null, 'pong') }
    const wrapped = promisifyAll(api)
    expect(wrapped.name).toBe('db')
    expect(wrapped.maxConns).toBe(5)
    expect(wrapped.nameAsync).toBeUndefined()
    expect(wrapped.maxConnsAsync).toBeUndefined()
    expect(typeof wrapped.pingAsync).toBe('function')
  })

  it('does not mutate the source object', () => {
    const api = { read: (cb) => cb(null, 1) }
    const before = Object.keys(api)
    promisifyAll(api)
    expect(Object.keys(api)).toEqual(before)
    expect(api.readAsync).toBeUndefined()
  })

  it('throws on a non-object input', () => {
    expect(() => promisifyAll(null)).toThrow(TypeError)
    expect(() => promisifyAll(42)).toThrow(TypeError)
  })
})
