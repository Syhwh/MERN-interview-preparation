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
    // Only a real chunk moves the counter; over-advances are no-ops at 100%.
    const advanced = this.#received < this.#total
    if (advanced) this.#received++
    const percent = Math.round((this.#received / this.#total) * 100)
    this.emit('progress', percent)
    // 'complete' fires exactly once — on the advance that lands the final
    // chunk. Later over-advances must not re-emit it (per README req. 3).
    if (advanced && this.#received === this.#total) {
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
