// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Use Node's built-in EventEmitter correctly: subclass it, respect the 'error'
 * convention, and bridge events to promises with events.once.
 *
 * See README.md for the full contract.
 */
import { EventEmitter } from 'node:events'

/** The payload delivered with the 'complete' event. */
export interface DownloadResult {
  chunks: number
}

/** Typed event map for the download lifecycle (Node EventEmitter generic form). */
export interface DownloadEvents {
  start: [totalChunks: number]
  progress: [percent: number]
  complete: [result: DownloadResult]
  error: [err: Error]
}

/**
 * A download modeled as a typed EventEmitter. Emits 'start', 'progress',
 * 'complete', and 'error'.
 */
export class DownloadManager extends EventEmitter<DownloadEvents> {
  constructor(totalChunks: number, options: { maxListeners?: number } = {}) {
    super()
    void totalChunks
    void options
    throw new Error('Not implemented')
  }

  /** Emit 'start' with the total chunk count. */
  begin(): this {
    throw new Error('Not implemented')
  }

  /** Record one received chunk; emit 'progress' and (on the last) 'complete'. */
  advance(): number {
    throw new Error('Not implemented')
  }

  /** Emit 'error'; with no 'error' listener this throws (Node convention). */
  fail(err: Error): this {
    void err
    throw new Error('Not implemented')
  }
}

/**
 * Resolve when `manager` emits 'complete', with that event's payload. Built on
 * `events.once`, so it rejects if the download emits 'error' first.
 */
export function waitForComplete(manager: DownloadManager): Promise<DownloadResult> {
  void manager
  throw new Error('Not implemented')
}
