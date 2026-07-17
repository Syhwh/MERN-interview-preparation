import type { Readable, Transform } from 'node:stream'

/**
 * Create a Transform that parses NDJSON: arbitrary Buffer/string chunks in,
 * one parsed value per line out (objectMode readable side).
 *
 * Contract highlights (see README.md for the full spec):
 * - lines may split across chunks, including mid-way through a multi-byte
 *   UTF-8 character — decode statefully, never `toString()` a partial buffer
 * - `\n` and `\r\n` both accepted; empty/whitespace-only lines skipped
 * - trailing line without a newline is emitted on flush
 * - invalid JSON destroys the stream with
 *   `Invalid JSON on line <n>: <snippet>` (1-based line number)
 * - a JSON `null` row also destroys the stream (push(null) is EOF in
 *   objectMode — fail loudly rather than truncate silently)
 */
export function createNdjsonParser(): Transform {
  throw new Error('Not implemented')
}

/**
 * Async-iterate the parsed values of an NDJSON source stream.
 *
 * Built on `createNdjsonParser` via `stream.pipeline`/`stream.compose` so that
 * errors from the source or the parser reject the iteration, and an early
 * consumer exit tears the source down.
 */
export async function* readNdjson(source: Readable): AsyncGenerator<unknown> {
  throw new Error('Not implemented')
}

/**
 * Serialize an iterable of values into an NDJSON byte stream
 * (`JSON.stringify(value) + '\n'` per value), lazily.
 *
 * A value JSON cannot represent (e.g. `undefined`) errors the stream
 * with a TypeError.
 */
export function writeNdjson(objects: Iterable<unknown>): Readable {
  throw new Error('Not implemented')
}
