/**
 * A minimal synchronous event emitter built from scratch (no node:events).
 * See README.md for the full contract.
 */
export class EventEmitter {
  /** @type {Map<string, Array<{ listener: Function, once: boolean }>>} */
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
    // Remove the most-recently-added match so duplicates peel off one at a time.
    for (let i = records.length - 1; i >= 0; i--) {
      if (records[i].listener === listener) {
        this.#remove(event, records[i])
        break
      }
    }
    return this
  }

  emit(event, ...args) {
    const records = this.#events.get(event)
    if (records === undefined || records.length === 0) return false
    // Iterate a copy: a `once` removal (or a listener that unsubscribes during
    // dispatch) must not shift the array out from under the loop.
    for (const record of records.slice()) {
      // `once` is removed BEFORE it runs, so a recursive re-emit can't re-fire
      // it, and it stays removed even if the listener throws.
      if (record.once) this.#remove(event, record)
      record.listener.apply(this, args)
    }
    return true
  }

  listenerCount(event) {
    return this.#events.get(event)?.length ?? 0
  }

  removeAllListeners(event) {
    if (event === undefined) this.#events.clear()
    else this.#events.delete(event)
    return this
  }

  /**
   * One record object per registration is the crux: the unsubscribe closure
   * captures its own record, so duplicate listeners stay distinct and a second
   * unsubscribe call finds nothing to remove (idempotent).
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
      this.#remove(event, record)
    }
  }

  #remove(event, record) {
    const records = this.#events.get(event)
    if (records === undefined) return
    const index = records.indexOf(record)
    if (index === -1) return
    records.splice(index, 1)
    // Drop empty entries so dynamic event names don't leak empty arrays.
    if (records.length === 0) this.#events.delete(event)
  }
}

function assertListener(listener) {
  if (typeof listener !== 'function') {
    throw new TypeError(`listener must be a function, got ${typeof listener}`)
  }
}
