import { Transform, type Readable, type Writable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { StringDecoder } from 'node:string_decoder'

/**
 * Concatenate Buffer chunks into one new Buffer, bytes in order.
 * Throws TypeError unless given an array whose every element is a Buffer.
 */
export function concatChunks(chunks: Buffer[]): Buffer {
  if (!Array.isArray(chunks)) {
    throw new TypeError('chunks must be an array of Buffers')
  }
  for (const chunk of chunks) {
    if (!Buffer.isBuffer(chunk)) {
      throw new TypeError('every chunk must be a Buffer')
    }
  }
  // Buffer.concat always allocates a fresh Buffer, so the result never
  // aliases an input — mutating it cannot corrupt the caller's chunks.
  return Buffer.concat(chunks)
}

/**
 * The number of bytes `s` occupies when encoded as UTF-8.
 * This is NOT `s.length` — that counts UTF-16 code units, not bytes.
 */
export function utf8Length(s: string): number {
  if (typeof s !== 'string') {
    throw new TypeError('expected a string')
  }
  return Buffer.byteLength(s, 'utf8')
}

/**
 * Drain a byte-mode Readable into a single Buffer via async iteration.
 * String chunks are encoded as UTF-8; any other chunk type rejects with
 * a TypeError. Stream errors reject the returned promise.
 */
export async function collectStream(readable: Readable): Promise<Buffer> {
  const chunks: Buffer[] = []
  // for await…of is the modern consumption idiom: it applies backpressure
  // (pulls one chunk at a time), surfaces 'error' as a rejection, and
  // destroys the source if we throw mid-loop — 'data' events do none of that.
  for await (const chunk of readable as AsyncIterable<unknown>) {
    if (Buffer.isBuffer(chunk)) {
      chunks.push(chunk)
    } else if (typeof chunk === 'string') {
      chunks.push(Buffer.from(chunk, 'utf8'))
    } else {
      throw new TypeError('collectStream expects Buffer or string chunks')
    }
  }
  return Buffer.concat(chunks)
}

/**
 * A Transform that takes arbitrary byte chunks in and emits one string per
 * '\n'-delimited line out (objectMode readable side, newline stripped).
 *
 * Chunk boundaries carry no meaning: a line — or a single multi-byte UTF-8
 * character — may be split anywhere, and lines still come out intact.
 */
export function lineSplitter(): Transform {
  // StringDecoder holds back the trailing bytes of an incomplete UTF-8
  // sequence until the next chunk completes it. Naive chunk.toString()
  // would emit U+FFFD replacement characters at every unlucky boundary.
  const decoder = new StringDecoder('utf8')
  let remainder = ''

  return new Transform({
    readableObjectMode: true,
    transform(chunk: Buffer, _encoding, callback) {
      // decodeStrings (default true) means string writes arrive here as
      // Buffers too, so the decoder sees every byte exactly once.
      remainder += decoder.write(chunk)
      let newlineAt = remainder.indexOf('\n')
      while (newlineAt !== -1) {
        this.push(remainder.slice(0, newlineAt))
        remainder = remainder.slice(newlineAt + 1)
        newlineAt = remainder.indexOf('\n')
      }
      callback()
    },
    flush(callback) {
      // end() releases anything the decoder buffered; a sequence still
      // incomplete at EOF decodes to U+FFFD (there is no more input coming).
      remainder += decoder.end()
      if (remainder !== '') {
        this.push(remainder)
      }
      callback()
    },
  })
}

/**
 * Copy every byte from `src` to `dst`, respecting backpressure, then end
 * `dst`. Resolves once `dst` has finished; rejects if either stream errors
 * (and pipeline destroys the other side, so nothing leaks).
 */
export async function copyWithBackpressure(src: Readable, dst: Writable): Promise<void> {
  // pipeline() is the whole answer at usage level: it pauses src when
  // dst.write() returns false, resumes on 'drain', forwards errors both
  // ways, and tears both streams down on failure. Hand-rolled
  // pause/resume is the interview follow-up, not the production choice.
  await pipeline(src, dst)
}
