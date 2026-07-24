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
 * The `Events` map is the contract: each key is an event name and its value is
 * the tuple of that event's argument types.
 *
 * TODO: the method signatures below are deliberately UN-typed against `Events` —
 * `event: string` and `...args: any[]` accept anything, so nothing is checked. Make
 * each method generic over `K extends keyof Events` so that:
 *   - `on`/`once`/`off`/`waitFor` only accept a known event name, and their
 *     callback/result args are `Events[K]`;
 *   - `emit(event, ...args)` requires exactly the `Events[K]` argument tuple.
 * The type-level test (`*.test-d.ts`) pins all of this and fails until you do.
 */
export class TypedEmitter<Events extends Record<string, unknown[]>> {
  /**
   * Registers `fn` for `event`. Returns an unsubscribe thunk that removes
   * exactly this registration and is safe to call more than once.
   */
  on(event: string, fn: (...args: any[]) => void): () => void {
    throw new Error('Not implemented')
  }

  /**
   * Like `on`, but the listener runs at most once and is removed BEFORE it is
   * invoked (a synchronous re-emit from inside the handler must not re-trigger it).
   */
  once(event: string, fn: (...args: any[]) => void): () => void {
    throw new Error('Not implemented')
  }

  /** Removes every registration of `fn` for `event`. */
  off(event: string, fn: (...args: any[]) => void): void {
    throw new Error('Not implemented')
  }

  /**
   * Invokes a snapshot of the listeners registered at call time, in
   * registration order. Returns whether any listener was registered.
   */
  emit(event: string, ...args: any[]): boolean {
    throw new Error('Not implemented')
  }

  /** Number of currently registered listeners for `event`. */
  listenerCount(event: string): number {
    throw new Error('Not implemented')
  }

  /**
   * Resolves with the args tuple of the first emission matching `filter`
   * (every emission matches when no filter is given). Rejects with
   * `TimeoutError` after `timeoutMs`. Cleans up its listener and timer on
   * both paths.
   */
  waitFor(
    event: string,
    options?: {
      timeoutMs?: number
      filter?: (...args: any[]) => boolean
    },
  ): Promise<any[]> {
    throw new Error('Not implemented')
  }
}
