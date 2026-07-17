const PENDING = 'pending'
const FULFILLED = 'fulfilled'
const REJECTED = 'rejected'

/**
 * A from-scratch Promise: settle-once state machine, chainable `.then`,
 * strictly asynchronous handler delivery (queueMicrotask), thenable adoption.
 */
export class MyPromise {
  /** @type {'pending' | 'fulfilled' | 'rejected'} */
  #state = PENDING
  #result = undefined
  /** @type {Array<() => void>} Settlement reactions, in registration order. */
  #subscribers = []

  constructor(executor) {
    if (typeof executor !== 'function') {
      throw new TypeError('MyPromise executor must be a function')
    }
    // Resolving lock: the FIRST resolve/reject call wins. This is distinct from
    // the settle guard in #settle — resolve(pendingThenable) locks the promise
    // immediately even though it settles later, so a subsequent reject() from
    // the executor must be ignored.
    let called = false
    const resolve = (value) => {
      if (called) return
      called = true
      this.#resolve(value)
    }
    const reject = (reason) => {
      if (called) return
      called = true
      this.#settle(REJECTED, reason)
    }
    try {
      executor(resolve, reject)
    } catch (error) {
      reject(error)
    }
  }

  /** Resolution procedure: unwrap thenables recursively, else fulfill. */
  #resolve(value) {
    if (value === this) {
      this.#settle(REJECTED, new TypeError('Chaining cycle detected: promise resolved with itself'))
      return
    }
    if ((typeof value === 'object' && value !== null) || typeof value === 'function') {
      let then
      try {
        then = value.then // access once — getters may throw or change
      } catch (error) {
        this.#settle(REJECTED, error)
        return
      }
      if (typeof then === 'function') {
        // Adopt: our fate becomes the thenable's. Foreign thenables may call
        // both callbacks, call one twice, or throw after calling — the
        // one-shot flag makes the first signal win.
        let adopted = false
        const once = (fn) => (arg) => {
          if (adopted) return
          adopted = true
          fn(arg)
        }
        try {
          then.call(
            value,
            once((v) => this.#resolve(v)),
            once((r) => this.#settle(REJECTED, r)),
          )
        } catch (error) {
          if (!adopted) {
            adopted = true
            this.#settle(REJECTED, error)
          }
        }
        return
      }
    }
    this.#settle(FULFILLED, value)
  }

  #settle(state, result) {
    if (this.#state !== PENDING) return
    this.#state = state
    this.#result = result
    // Reactions were queued while pending; deliver each in its own microtask,
    // preserving registration order (microtask queue is FIFO).
    for (const run of this.#subscribers) queueMicrotask(run)
    this.#subscribers = []
  }

  then(onFulfilled, onRejected) {
    return new MyPromise((resolve, reject) => {
      const run = () => {
        const handler = this.#state === FULFILLED ? onFulfilled : onRejected
        if (typeof handler !== 'function') {
          // Passthrough: value flows to the next fulfillment handler,
          // reason to the next rejection handler.
          if (this.#state === FULFILLED) resolve(this.#result)
          else reject(this.#result)
          return
        }
        try {
          resolve(handler(this.#result)) // resolve() adopts returned thenables
        } catch (error) {
          reject(error)
        }
      }
      // Never run handlers synchronously — even when already settled — so
      // callers observe one consistent ordering (no Zalgo).
      if (this.#state === PENDING) this.#subscribers.push(run)
      else queueMicrotask(run)
    })
  }

  catch(onRejected) {
    return this.then(undefined, onRejected)
  }

  finally(onFinally) {
    if (typeof onFinally !== 'function') return this.then(onFinally, onFinally)
    return this.then(
      // Resolve the callback's result first so a rejecting thenable (or a
      // throw, via then's try/catch) wins; otherwise the original outcome
      // passes through untouched.
      (value) => MyPromise.resolve(onFinally()).then(() => value),
      (reason) =>
        MyPromise.resolve(onFinally()).then(() => {
          throw reason
        }),
    )
  }

  static resolve(value) {
    if (value instanceof MyPromise) return value
    return new MyPromise((resolve) => resolve(value)) // adopts thenables
  }

  static reject(reason) {
    return new MyPromise((_resolve, reject) => reject(reason))
  }
}
