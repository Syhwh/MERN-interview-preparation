import { describe, expect, it, vi } from 'vitest'
import { MyPromise } from '../src/index.js'

/** Flush enough microtask turns for any pending handler chain to drain. */
async function flushMicrotasks(turns = 10) {
  for (let i = 0; i < turns; i++) await null
}

describe('MyPromise — construction & executor', () => {
  it('calls the executor synchronously', () => {
    let ran = false
    // The body must have executed by the time the constructor returns.
    // eslint-disable-next-line no-new
    new MyPromise(() => {
      ran = true
    })
    expect(ran).toBe(true)
  })

  it('fulfills with the value passed to resolve (sync and deferred)', async () => {
    const sync = new MyPromise((resolve) => resolve(42))
    await expect(sync).resolves.toBe(42)

    const deferred = new MyPromise((resolve) => queueMicrotask(() => resolve('later')))
    await expect(deferred).resolves.toBe('later')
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

  it('a throw AFTER the executor already settled is ignored (settle-once)', async () => {
    const p = new MyPromise((resolve) => {
      resolve('fulfilled')
      throw new Error('too late')
    })
    await expect(p).resolves.toBe('fulfilled')
  })

  it('throws a synchronous TypeError when the executor is not a function', () => {
    expect(() => new MyPromise()).toThrow(TypeError)
    expect(() => new MyPromise(null)).toThrow(TypeError)
    expect(() => new MyPromise(42)).toThrow(TypeError)
  })
})

describe('MyPromise — settle-once state machine', () => {
  it('resolve twice then reject keeps the first value', async () => {
    const p = new MyPromise((resolve, reject) => {
      resolve('first')
      resolve('second')
      reject(new Error('too late'))
    })
    await expect(p).resolves.toBe('first')
  })

  it('reject wins if it is called first, later resolve is ignored', async () => {
    const reason = new Error('first')
    const p = new MyPromise((resolve, reject) => {
      reject(reason)
      resolve('ignored')
    })
    await expect(p).rejects.toBe(reason)
  })

  it('the resolving lock beats the settle guard: resolve(pendingThenable) then reject() is a no-op', async () => {
    // resolve() receives a still-pending thenable — the promise is LOCKED (its fate
    // is now the thenable's) even though it has not settled yet. A later reject()
    // from the executor must be ignored, which the settle guard alone can't express
    // (state is still PENDING while adoption is in flight).
    let innerResolve
    const pendingThenable = {
      then(res) {
        innerResolve = res
      },
    }
    const p = new MyPromise((resolve, reject) => {
      resolve(pendingThenable)
      reject(new Error('must be ignored — already locked'))
    })
    innerResolve('adopted after lock')
    await expect(p).resolves.toBe('adopted after lock')
  })
})

describe('MyPromise — then: chaining & transforms', () => {
  it('returns a NEW MyPromise (not this) and chains transformed values', async () => {
    const p = new MyPromise((resolve) => resolve(1))
    const chained = p.then((v) => v + 1)
    expect(chained).toBeInstanceOf(MyPromise)
    expect(chained).not.toBe(p)
    await expect(chained.then((v) => v * 10)).resolves.toBe(20)
  })

  it('a throw inside a fulfillment handler rejects the chained promise', async () => {
    const boom = new Error('handler boom')
    const p = new MyPromise((resolve) => resolve('ok')).then(() => {
      throw boom
    })
    await expect(p).rejects.toBe(boom)
  })

  it('a handler returning a value fulfills the chain; the same handler is not reused', async () => {
    const p = new MyPromise((resolve) => resolve(2))
    await expect(p.then((v) => v * 3)).resolves.toBe(6)
    // A second, independent subscription on the ORIGINAL promise still sees 2.
    await expect(p.then((v) => v)).resolves.toBe(2)
  })
})

describe('MyPromise — asynchronous handler delivery (no Zalgo)', () => {
  it('runs the handler after the synchronous code that scheduled it, even when already settled', async () => {
    const log = []
    const settled = new MyPromise((resolve) => resolve('done'))
    settled.then((v) => log.push(`then:${v}`))
    log.push('sync-after-then')
    expect(log).toEqual(['sync-after-then']) // handler must NOT have run yet
    await flushMicrotasks()
    expect(log).toEqual(['sync-after-then', 'then:done'])
  })

  it('delivers a rejection handler asynchronously on an already-rejected promise', async () => {
    const reason = new Error('already dead')
    const p = new MyPromise((_resolve, reject) => reject(reason))
    await flushMicrotasks() // ensure fully settled before subscribing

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

  it('a microtask handler runs BEFORE a macrotask (setTimeout) — microtask timing, not a timer', async () => {
    // Uses real timers: the handler must be delivered on the microtask queue, which
    // always drains before any setTimeout callback. A setTimeout-based (macrotask)
    // implementation would reverse this order.
    const log = []
    const settled = new MyPromise((resolve) => resolve('v'))
    await new Promise((done) => {
      setTimeout(() => {
        log.push('macro')
        done()
      }, 0)
      settled.then(() => log.push('micro'))
    })
    expect(log).toEqual(['micro', 'macro'])
  })
})

describe('MyPromise — multiple subscribers', () => {
  it('fires every subscriber on the same promise, in registration order', async () => {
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

  it('one subscriber throwing does not starve the others (one microtask per reaction)', async () => {
    const log = []
    const p = new MyPromise((resolve) => resolve('v'))
    // First subscriber throws — its OWN chain rejects (caught here), the sibling still fires.
    p.then(() => {
      log.push('a')
      throw new Error('isolated')
    }).catch(() => log.push('a-caught'))
    p.then((v) => log.push(`b:${v}`))
    await flushMicrotasks()
    expect(log).toContain('a')
    expect(log).toContain('a-caught')
    expect(log).toContain('b:v') // sibling was not starved by the throwing handler
  })

  it('subscribers registered AFTER settlement still fire', async () => {
    const p = new MyPromise((resolve) => resolve('settled'))
    await flushMicrotasks()
    await expect(p.then((v) => `${v}!`)).resolves.toBe('settled!')
  })
})

describe('MyPromise — passthrough (non-function handlers)', () => {
  it('passes a value through missing / null / non-function fulfillment handlers', async () => {
    const value = await new MyPromise((resolve) => resolve('kept'))
      .then() // no handlers at all
      .then(null, null)
      .then('not a function')
      .then((v) => v)
    expect(value).toBe('kept')
  })

  it('passes a reason through a chain that has no rejection handler until catch', async () => {
    const reason = new Error('falls through')
    const caught = new MyPromise((_resolve, reject) => reject(reason))
      .then((v) => `never:${v}`) // no onRejected → reason must pass through
      .then()
      .catch((e) => e)
    await expect(caught).resolves.toBe(reason)
  })
})

describe('MyPromise — thenable adoption', () => {
  it('adopts a thenable passed to resolve', async () => {
    const thenable = {
      then(resolve) {
        resolve('adopted')
      },
    }
    const p = new MyPromise((resolve) => resolve(thenable))
    await expect(p).resolves.toBe('adopted')
  })

  it('adopts a thenable returned from a handler, recursively to the innermost value', async () => {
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

  it('first signal wins when a foreign thenable misbehaves (resolve, resolve, reject)', async () => {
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

  it('rejects when an adopted thenable throws from its then()', async () => {
    const boom = new Error('hostile thenable')
    const hostile = {
      then() {
        throw boom
      },
    }
    const p = new MyPromise((resolve) => resolve(hostile))
    await expect(p).rejects.toBe(boom)
  })

  it('rejects when reading the .then property throws (accessed once)', async () => {
    const boom = new Error('throwing getter')
    const hostile = {
      get then() {
        throw boom
      },
    }
    const p = new MyPromise((resolve) => resolve(hostile))
    await expect(p).rejects.toBe(boom)
  })

  it('a thenable that throws AFTER already calling resolve does not override the first signal', async () => {
    const boom = new Error('post-call throw')
    const tricky = {
      then(resolve) {
        resolve('first-wins')
        throw boom
      },
    }
    const p = new MyPromise((resolve) => resolve(tricky))
    await expect(p).resolves.toBe('first-wins')
  })
})

describe('MyPromise — self-resolution', () => {
  it('resolving a promise with itself rejects with TypeError', async () => {
    let resolveIt
    const p = new MyPromise((resolve) => {
      resolveIt = resolve
    })
    resolveIt(p)
    await expect(p).rejects.toBeInstanceOf(TypeError)
  })
})

describe('MyPromise — catch', () => {
  it('recovers from a rejection and the chain continues fulfilled', async () => {
    const result = new MyPromise((_resolve, reject) => reject(new Error('transient')))
      .catch((error) => `recovered from ${error.message}`)
      .then((v) => v.toUpperCase())
    await expect(result).resolves.toBe('RECOVERED FROM TRANSIENT')
  })

  it('catch is equivalent to then(undefined, fn) — a fulfilled value passes straight through', async () => {
    const onReject = vi.fn()
    const p = new MyPromise((resolve) => resolve('clean')).catch(onReject)
    await expect(p).resolves.toBe('clean')
    expect(onReject).not.toHaveBeenCalled()
  })
})

describe('MyPromise — finally', () => {
  it('runs with no arguments and passes a fulfilled value through', async () => {
    const onFinally = vi.fn()
    const p = new MyPromise((resolve) => resolve(7)).finally(onFinally)
    await expect(p).resolves.toBe(7)
    expect(onFinally).toHaveBeenCalledTimes(1)
    expect(onFinally).toHaveBeenCalledWith()
  })

  it('runs on a rejected chain and passes the reason through', async () => {
    const reason = new Error('original failure')
    const onFinally = vi.fn()
    const p = new MyPromise((_resolve, reject) => reject(reason)).finally(onFinally)
    await expect(p).rejects.toBe(reason)
    expect(onFinally).toHaveBeenCalledTimes(1)
    expect(onFinally).toHaveBeenCalledWith()
  })

  it('a throw inside finally wins over both the value and the reason', async () => {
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

  it('an async cleanup (rejecting thenable) from finally replaces the outcome', async () => {
    const cleanupBoom = new Error('cleanup failed')
    const p = new MyPromise((resolve) => resolve('value')).finally(() => ({
      then(_resolve, reject) {
        reject(cleanupBoom)
      },
    }))
    await expect(p).rejects.toBe(cleanupBoom)
  })

  it('a non-function finally argument passes the outcome through both ways', async () => {
    await expect(new MyPromise((resolve) => resolve('kept')).finally(null)).resolves.toBe('kept')
    const reason = new Error('kept-reason')
    await expect(
      new MyPromise((_resolve, reject) => reject(reason)).finally(undefined),
    ).rejects.toBe(reason)
  })
})

describe('MyPromise — statics', () => {
  it('resolve passes MyPromise instances through unchanged', () => {
    const existing = new MyPromise((resolve) => resolve('same'))
    expect(MyPromise.resolve(existing)).toBe(existing)
  })

  it('resolve wraps a plain value and resolves with undefined when given none', async () => {
    await expect(MyPromise.resolve(5)).resolves.toBe(5)
    await expect(MyPromise.resolve()).resolves.toBeUndefined()
  })

  it('resolve adopts a plain thenable', async () => {
    const thenable = {
      then(resolve) {
        resolve('adopted')
      },
    }
    const p = MyPromise.resolve(thenable)
    expect(p).toBeInstanceOf(MyPromise)
    await expect(p).resolves.toBe('adopted')
  })

  it('reject produces a rejected promise without ever unwrapping', async () => {
    const reason = new Error('rejected')
    await expect(MyPromise.reject(reason)).rejects.toBe(reason)

    // Even a promise passed as the reason stays the reason — no adoption.
    const innocent = MyPromise.resolve('value')
    await expect(MyPromise.reject(innocent)).rejects.toBe(innocent)
  })
})

describe('MyPromise — interop & determinism', () => {
  it('is natively awaitable (a plain thenable) — await unwraps it', async () => {
    const value = await new MyPromise((resolve) => resolve({ then: (res) => res(42) }))
    expect(value).toBe(42) // adopted through native await
  })

  it('subscribing the same settled promise twice yields the same value each time', async () => {
    const p = new MyPromise((resolve) => resolve('stable'))
    const [a, b] = await Promise.all([p.then((v) => v), p.then((v) => v)])
    expect(a).toBe('stable')
    expect(b).toBe('stable')
  })
})
