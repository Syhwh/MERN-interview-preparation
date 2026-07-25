import type { Readable, Transform, Writable } from 'node:stream'

/**
 * Concatenate Buffer chunks into one new Buffer, bytes in order.
 * `[]` → zero-length Buffer. Throws TypeError unless given an array whose
 * every element is a Buffer. See README.md for the full contract.
 */
export function concatChunks(chunks: Buffer[]): Buffer {
  throw new Error('Not implemented')
}

/**
 * The number of bytes `s` occupies when encoded as UTF-8 — not `s.length`.
 * Throws TypeError on non-string input.
 */
export function utf8Length(s: string): number {
  throw new Error('Not implemented')
}

/**
 * Drain a byte-mode Readable into a single Buffer using async iteration
 * (`for await…of` — no 'data' listeners). String chunks are UTF-8 encoded;
 * any other chunk type rejects with TypeError. Stream errors reject.
 */
export function collectStream(readable: Readable): Promise<Buffer> {
  throw new Error('Not implemented')
}

/**
 * A Transform: arbitrary byte chunks in, one string per '\n'-delimited line
 * out (objectMode readable side, newline stripped). Lines — and multi-byte
 * UTF-8 characters — may be split across chunk boundaries; never emit a
 * torn character.
 */
export function lineSplitter(): Transform {
  throw new Error('Not implemented')
}

/**
 * Copy every byte from `src` to `dst` respecting backpressure, end `dst`,
 * and resolve once it has finished. Rejects if either stream errors; the
 * other side must be destroyed so nothing leaks.
 */
export function copyWithBackpressure(src: Readable, dst: Writable): Promise<void> {
  throw new Error('Not implemented')
}
