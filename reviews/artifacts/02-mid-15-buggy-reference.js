// SEEDED-DEFECT SNAPSHOT — do not fix. Candidate material for a code-review assessment.
// Defect: 'complete' is re-emitted on EVERY advance() past 100% (the #received >= #total
// guard stays true after the final chunk), instead of firing exactly once per lifecycle.
// Source: packages/02-js-async/exercises/mid/15-node-event-emitter/solution/index.js
// (verbatim copy of the buggy reference as shipped, snapshotted 2026-07-23).

/**
 * Use Node's built-in EventEmitter correctly: subclass it, respect the 'error'
 * convention, and bridge events to promises with events.once.
 * See README.md for the full contract.
 */
import { EventEmitter, once } from 'node:events'

/**
 * @typedef {{ chunks: number }} DownloadResult
 */

export class DownloadManager extends EventEmitter {
  #total
  #received = 0

  constructor(totalChunks, options = {}) {
    super()
    if (!Number.isInteger(totalChunks) || totalChunks <= 0) {
      throw new RangeError('totalChunks must be a positive integer')
    }
    // Let consumers register many observers without the default-10 warning.
    if (options.maxListeners !== undefined) {
      this.setMaxListeners(options.maxListeners)
    }
    this.#total = totalChunks
  }

  begin() {
    this.emit('start', this.#total)
    return this
  }

  advance() {
    if (this.#received < this.#total) this.#received++
    const percent = Math.round((this.#received / this.#total) * 100)
    this.emit('progress', percent)
    if (this.#received >= this.#total) {
      this.emit('complete', { chunks: this.#total })
    }
    return percent
  }

  fail(err) {
    // Node convention: 'error' with no listener throws, so failures are never silent.
    this.emit('error', err)
    return this
  }
}

/**
 * Bridge 'complete' to a promise. `events.once` resolves with the emitted args
 * as an array (we unwrap the first) and rejects automatically if 'error' fires.
 *
 * @param {DownloadManager} manager
 * @returns {Promise<DownloadResult>}
 */
export async function waitForComplete(manager) {
  const [result] = await once(manager, 'complete')
  return result
}
