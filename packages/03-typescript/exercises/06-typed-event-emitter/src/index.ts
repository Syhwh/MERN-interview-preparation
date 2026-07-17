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

export class TypedEmitter<Events extends Record<string, unknown[]>> {
  /**
   * Registers `fn` for `event`. Returns an unsubscribe thunk that removes
   * exactly this registration and is safe to call more than once.
   */
  on<K extends keyof Events>(
    event: K,
    fn: (...args: Events[K]) => void,
  ): () => void {
    throw new Error('Not implemented')
  }

  /**
   * Like `on`, but the listener runs at most once and is removed BEFORE it is
   * invoked (a synchronous re-emit from inside the handler must not re-trigger it).
   */
  once<K extends keyof Events>(
    event: K,
    fn: (...args: Events[K]) => void,
  ): () => void {
    throw new Error('Not implemented')
  }

  /** Removes every registration of `fn` for `event`. */
  off<K extends keyof Events>(
    event: K,
    fn: (...args: Events[K]) => void,
  ): void {
    throw new Error('Not implemented')
  }

  /**
   * Invokes a snapshot of the listeners registered at call time, in
   * registration order. Returns whether any listener was registered.
   */
  emit<K extends keyof Events>(event: K, ...args: Events[K]): boolean {
    throw new Error('Not implemented')
  }

  /** Number of currently registered listeners for `event`. */
  listenerCount<K extends keyof Events>(event: K): number {
    throw new Error('Not implemented')
  }

  /**
   * Resolves with the args tuple of the first emission matching `filter`
   * (every emission matches when no filter is given). Rejects with
   * `TimeoutError` after `timeoutMs`. Cleans up its listener and timer on
   * both paths.
   */
  waitFor<K extends keyof Events>(
    event: K,
    options?: {
      timeoutMs?: number
      filter?: (...args: Events[K]) => boolean
    },
  ): Promise<Events[K]> {
    throw new Error('Not implemented')
  }
}
