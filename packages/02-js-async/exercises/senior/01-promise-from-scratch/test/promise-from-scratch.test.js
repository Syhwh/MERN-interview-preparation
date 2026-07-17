import { describe, expect, it, vi } from 'vitest'
import { MyPromise } from '../src/index.js'

/** Flush enough microtask turns for any pending handler chain to drain. */
async function flushMicrotasks(turns = 10) {
  for (let i = 0; i < turns; i++) await null
}

describe('MyPromise — normal cases', () => {
  it('fulfills with the value passed to resolve', async () => {
    const sync = new MyPromise((resolve) => resolve(42))
    await expect(sync).resolves.toBe(42)

    const async = new MyPromise((resolve) => queueMicrotask(() => resolve('later')))
    await expect(async).resolves.toBe('later')
  })

  it('rejects with the reason passed to reject', async () => {
    const reason = new Error('nope')
    const p = new MyPromise((_resolve, reject) => reject(reason))
    await expect(p).rejects.toBe(reason)
  })

  it('a synchronous throw in the executor rejects the promise', async () => {
    const boom = new Error('executor exploded')
    const p = new MyPromise(() => {
      throw boom
    })
    await expect(p).rejects.toBe(boom)
  })

  it('then returns a new MyPromise and chains transformed values', async () => {
    const p = new MyPromise((resolve) => resolve(1))
    const chained = p.then((v) => v + 1)
    expect(chained).toBeInstanceOf(MyPromise)
    expect(chained).not.toBe(p)
    await expect(chained.then((v) => v * 10)).resolves.toBe(20)
  })

  it('calls handlers asynchronously, after the synchronous code that scheduled them', async () => {
    const log = []
    const settled = new MyPromise((resolve) => resolve('done'))
    settled.then((v) => log.push(`then:${v}`))
    log.push('sync-after-then')
    expect(log).toEqual(['sync-after-then']) // handler must NOT have run yet
    await flushMicrotasks()
    expect(log).toEqual(['sync-after-then', 'then:done'])
  })

  it('fires every then subscriber on the same promise, in registration order', async () => {
    const log = []
    let resolveIt
    const p = new MyPromise((resolve) => {
      resolveIt = resolve
    })
    p.then((v) => log.push(`first:${v}`))
    p.then((v) => log.push(`second:${v}`))
    p.then((v) => log.push(`third:${v}`))
    resolveIt('go')
    await flushMicrotasks()
    expect(log).toEqual(['first:go', 'second:go', 'third:go'])
  })

  it('a throw inside a handler rejects the chained promise', async () => {
    const boom = new Error('handler boom')
    const p = new MyPromise((resolve) => resolve('ok')).then(() => {
      throw boom
    })
    await expect(p).rejects.toBe(boom)
  })

  it('catch recovers from a rejection and the chain continues fulfilled', async () => {
    const result = new MyPromise((_resolve, reject) => reject(new Error('transient')))
      .catch((error) => `recovered from ${error.message}`)
      .then((v) => v.toUpperCase())
    await expect(result).resolves.toBe('RECOVERED FROM TRANSIENT')
  })

  it('finally runs with no arguments and passes the value through', async () => {
    const onFinally = vi.fn()
    const p = new MyPromise((resolve) => resolve(7)).finally(onFinally)
    await expect(p).resolves.toBe(7)
    expect(onFinally).toHaveBeenCalledTimes(1)
    expect(onFinally).toHaveBeenCalledWith()
  })

  it('MyPromise.resolve passes instances through unchanged and wraps plain values', async () => {
    const existing = new MyPromise((resolve) => resolve('same'))
    expect(MyPromise.resolve(existing)).toBe(existing)
    await expect(MyPromise.resolve(5)).resolves.toBe(5)
  })

  it('MyPromise.reject produces a rejected promise without unwrapping', async () => {
    const reason = new Error('rejected')
    await expect(MyPromise.reject(reason)).rejects.toBe(reason)

    // Even a promise passed as reason stays the reason — no adoption.
    const innocent = MyPromise.resolve('value')
    await expect(MyPromise.reject(innocent)).rejects.toBe(innocent)
  })
})

describe('MyPromise — edge cases', () => {
  it('settle-once: resolve twice then reject keeps the first value', async () => {
    const p = new MyPromise((resolve, reject) => {
      resolve('first')
      resolve('second')
      reject(new Error('too late'))
    })
    await expect(p).resolves.toBe('first')
  })

  it('then on an already-rejected promise calls the rejection handler, asynchronously', async () => {
    const reason = new Error('already dead')
    const p = new MyPromise((_resolve, reject) => reject(reason))
    await flushMicrotasks() // ensure it is fully settled before subscribing

    const log = []
    p.then(
      () => log.push('fulfilled?!'),
      (e) => log.push(`rejected:${e.message}`),
    )
    log.push('sync')
    expect(log).toEqual(['sync'])
    await flushMicrotasks()
    expect(log).toEqual(['sync', 'rejected:already dead'])
  })

  it('passes value and reason through non-function handlers', async () => {
    const value = await new MyPromise((resolve) => resolve('kept'))
      .then() // no handlers at all
      .then(null, null)
      .then('not a function')
      .then((v) => v)
    expect(value).toBe('kept')

    const reason = new Error('falls through')
    const caught = new MyPromise((_resolve, reject) => reject(reason))
      .then((v) => `never:${v}`) // no onRejected → reason must pass through
      .then()
      .catch((e) => e)
    await expect(caught).resolves.toBe(reason)
  })

  it('adopts a thenable returned from a handler, recursively', async () => {
    const nested = {
      then(resolve) {
        resolve({
          then(innerResolve) {
            innerResolve('innermost')
          },
        })
      },
    }
    const p = new MyPromise((resolve) => resolve('start')).then(() => nested)
    await expect(p).resolves.toBe('innermost')
  })

  it('adopts a thenable passed to resolve, and first signal wins on misbehavers', async () => {
    const misbehaving = {
      then(resolve, reject) {
        resolve('winner')
        resolve('double-call')
        reject(new Error('too late'))
      },
    }
    const p = new MyPromise((resolve) => resolve(misbehaving))
    await expect(p).resolves.toBe('winner')
  })

  it('rejects when an adopted thenable throws from its then', async () => {
    const boom = new Error('hostile thenable')
    const hostile = {
      then() {
        throw boom
      },
    }
    const p = new MyPromise((resolve) => resolve(hostile))
    await expect(p).rejects.toBe(boom)
  })

  it('resolving a promise with itself rejects with TypeError', async () => {
    let resolveIt
    const p = new MyPromise((resolve) => {
      resolveIt = resolve
    })
    resolveIt(p)
    await expect(p).rejects.toBeInstanceOf(TypeError)
  })

  it('finally on a rejected chain runs and passes the reason through', async () => {
    const reason = new Error('original failure')
    const onFinally = vi.fn()
    const p = new MyPromise((_resolve, reject) => reject(reason)).finally(onFinally)
    await expect(p).rejects.toBe(reason)
    expect(onFinally).toHaveBeenCalledTimes(1)
    expect(onFinally).toHaveBeenCalledWith()
  })

  it("a throw inside finally wins over both the value and the reason", async () => {
    const finallyBoom = new Error('finally exploded')

    const fulfilled = new MyPromise((resolve) => resolve('value')).finally(() => {
      throw finallyBoom
    })
    await expect(fulfilled).rejects.toBe(finallyBoom)

    const rejected = new MyPromise((_resolve, reject) => reject(new Error('original'))).finally(
      () => {
        throw finallyBoom
      },
    )
    await expect(rejected).rejects.toBe(finallyBoom)
  })

  it('MyPromise.resolve adopts plain thenables', async () => {
    const thenable = {
      then(resolve) {
        resolve('adopted')
      },
    }
    const p = MyPromise.resolve(thenable)
    expect(p).toBeInstanceOf(MyPromise)
    await expect(p).resolves.toBe('adopted')
  })
})
