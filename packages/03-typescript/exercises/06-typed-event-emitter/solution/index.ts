/**
 * Typed event emitter — the event map is the contract.
 * See README.md for the full contract.
 */

/** Rejection reason for `waitFor` timeouts. */
export class TimeoutError extends Error {
  constructor(message = 'Timed out') {
    super(message)
    this.name = 'TimeoutError'
  }
}

/**
 * One registration. Entries are compared by object identity, which is what
 * makes unsubscribe idempotent and duplicate registrations independent.
 */
type Entry<Args extends unknown[]> = {
  readonly fn: (...args: Args) => void
  readonly once: boolean
}

export class TypedEmitter<Events extends Record<string, unknown[]>> {
  /**
   * Internal storage erases each event's tuple type (a Map value cannot depend
   * on its key's type). `#bucket` is the single boundary that restores it.
   */
  readonly #buckets = new Map<keyof Events, Entry<never[]>[]>()

  #bucket<K extends keyof Events>(event: K): Entry<Events[K]>[] {
    let bucket = this.#buckets.get(event)
    if (bucket === undefined) {
      bucket = []
      this.#buckets.set(event, bucket)
    }
    // Safe: only listeners registered under `event` (typed Events[K]) are ever
    // stored in this bucket — the erased type exists only inside this class.
    // (Two-step cast: TS won't relate the erased and per-key generic directly.)
    return bucket as unknown as Entry<Events[K]>[]
  }

  #add<K extends keyof Events>(
    event: K,
    fn: (...args: Events[K]) => void,
    once: boolean,
  ): () => void {
    const bucket = this.#bucket(event)
    const entry: Entry<Events[K]> = { fn, once }
    bucket.push(entry)
    return () => {
      // Identity lookup: removes exactly this registration, and a second call
      // finds nothing — idempotent even when `fn` is registered elsewhere too.
      const index = bucket.indexOf(entry)
      if (index !== -1) bucket.splice(index, 1)
    }
  }

  on<K extends keyof Events>(
    event: K,
    fn: (...args: Events[K]) => void,
  ): () => void {
    return this.#add(event, fn, false)
  }

  once<K extends keyof Events>(
    event: K,
    fn: (...args: Events[K]) => void,
  ): () => void {
    return this.#add(event, fn, true)
  }

  off<K extends keyof Events>(
    event: K,
    fn: (...args: Events[K]) => void,
  ): void {
    const bucket = this.#bucket(event)
    for (let i = bucket.length - 1; i >= 0; i--) {
      if (bucket[i]?.fn === fn) bucket.splice(i, 1)
    }
  }

  emit<K extends keyof Events>(event: K, ...args: Events[K]): boolean {
    const bucket = this.#bucket(event)
    if (bucket.length === 0) return false

    // Snapshot: listeners added or removed by handlers during this emit only
    // affect later emits.
    const snapshot = [...bucket]
    for (const entry of snapshot) {
      if (entry.once) {
        // Remove BEFORE invoking so a synchronous re-emit inside the handler
        // cannot re-trigger it. (It may already be gone — that's fine.)
        const index = bucket.indexOf(entry)
        if (index !== -1) bucket.splice(index, 1)
      }
      entry.fn(...args)
    }
    return true
  }

  listenerCount<K extends keyof Events>(event: K): number {
    return this.#buckets.get(event)?.length ?? 0
  }

  waitFor<K extends keyof Events>(
    event: K,
    options?: {
      timeoutMs?: number
      filter?: (...args: Events[K]) => boolean
    },
  ): Promise<Events[K]> {
    const timeoutMs = options?.timeoutMs
    const filter = options?.filter

    return new Promise<Events[K]>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout> | undefined

      const settle = (unsubscribe: () => void): void => {
        unsubscribe()
        if (timer !== undefined) clearTimeout(timer)
      }

      const unsubscribe = this.on(event, (...args) => {
        if (filter !== undefined && !filter(...args)) return // keep waiting
        settle(unsubscribe)
        resolve(args)
      })

      if (timeoutMs !== undefined) {
        timer = setTimeout(() => {
          settle(unsubscribe)
          reject(
            new TimeoutError(
              `Timed out after ${timeoutMs}ms waiting for "${String(event)}"`,
            ),
          )
        }, timeoutMs)
      }
    })
  }
}
