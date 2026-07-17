/**
 * A synchronous event emitter with Node-like semantics: snapshot dispatch,
 * remove-before-invoke `once`, the `'error'` convention, and string/symbol keys.
 * See README.md for the full contract.
 */
export class Emitter {
  /** @type {Map<string | symbol, Array<{ listener: Function, once: boolean }>>} */
  #events = new Map()

  on(event, listener) {
    return this.#add(event, listener, false)
  }

  once(event, listener) {
    return this.#add(event, listener, true)
  }

  off(event, listener) {
    assertListener(listener)
    const records = this.#events.get(event)
    if (records === undefined) return this
    // Most recently added match, so duplicate registrations peel off LIFO.
    for (let i = records.length - 1; i >= 0; i--) {
      if (records[i].listener === listener) {
        this.#removeRecord(event, records[i])
        break
      }
    }
    return this
  }

  emit(event, ...args) {
    const records = this.#events.get(event)
    if (records === undefined) {
      // Node convention: an unheard 'error' must be loud, never silent.
      if (event === 'error') {
        throw args.length > 0 ? args[0] : new Error("Unhandled 'error' event")
      }
      return false
    }

    // The snapshot fixes who runs in THIS emit: subscriptions and removals
    // performed by listeners only affect future emits.
    const snapshot = records.slice()
    for (const record of snapshot) {
      // `once` is deregistered BEFORE invoking, so a recursive emit of the
      // same event cannot re-fire it. If the record is already gone (consumed
      // by a nested emit, or manually off'd mid-emit) it must not run again.
      if (record.once && !this.#removeRecord(event, record)) continue
      record.listener.apply(this, args)
    }
    return true
  }

  listenerCount(event) {
    return this.#events.get(event)?.length ?? 0
  }

  removeAllListeners(event) {
    if (event === undefined) {
      this.#events.clear()
    } else {
      this.#events.delete(event)
    }
    return this
  }

  eventNames() {
    return [...this.#events.keys()]
  }

  /**
   * Registration records (one object per on/once call) are what make duplicate
   * listeners and idempotent unsubscribe trivial: each unsubscribe closes over
   * its own record, and a record can be spliced out at most once.
   */
  #add(event, listener, once) {
    assertListener(listener)
    let records = this.#events.get(event)
    if (records === undefined) {
      records = []
      this.#events.set(event, records)
    }
    const record = { listener, once }
    records.push(record)
    return () => {
      this.#removeRecord(event, record)
    }
  }

  /** @returns {boolean} Whether the record was still registered. */
  #removeRecord(event, record) {
    const records = this.#events.get(event)
    if (records === undefined) return false
    const index = records.indexOf(record)
    if (index === -1) return false
    records.splice(index, 1)
    // Drop the whole entry so dynamic event names don't leak empty arrays.
    if (records.length === 0) this.#events.delete(event)
    return true
  }
}

function assertListener(listener) {
  if (typeof listener !== 'function') {
    throw new TypeError(`listener must be a function, got ${typeof listener}`)
  }
}
