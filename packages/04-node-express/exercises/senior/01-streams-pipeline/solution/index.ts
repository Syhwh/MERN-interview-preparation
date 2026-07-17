import { Readable, Transform } from 'node:stream'
import { StringDecoder } from 'node:string_decoder'

const SNIPPET_MAX = 40

/**
 * Create a Transform that parses NDJSON: arbitrary Buffer/string chunks in,
 * one parsed value per line out (objectMode readable side).
 * See README.md for the full contract.
 */
export function createNdjsonParser(): Transform {
  // StringDecoder buffers the bytes of an incomplete UTF-8 sequence at a chunk
  // boundary instead of emitting replacement characters — the one thing naive
  // `chunk.toString()` gets wrong.
  const decoder = new StringDecoder('utf8')
  let remainder = ''
  let lineNumber = 0

  /** Parse one physical line; returns an Error instead of throwing so the
   *  caller can fail the stream via callback(error). */
  function parseLine(rawLine: string, push: (value: unknown) => void): Error | undefined {
    lineNumber += 1
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
    if (line.trim() === '') return undefined
    try {
      const value: unknown = JSON.parse(line)
      // In objectMode, push(null) means end-of-stream — a JSON `null` row is
      // unrepresentable. Failing loudly beats silently truncating the stream.
      if (value === null) {
        return new Error(
          `NDJSON null on line ${lineNumber} cannot be emitted: null ends an objectMode stream`,
        )
      }
      push(value)
      return undefined
    } catch {
      const snippet = line.length > SNIPPET_MAX ? `${line.slice(0, SNIPPET_MAX)}…` : line
      return new Error(`Invalid JSON on line ${lineNumber}: ${snippet}`)
    }
  }

  return new Transform({
    readableObjectMode: true,
    transform(chunk: Buffer, _encoding, callback) {
      remainder += decoder.write(chunk)
      let newlineAt = remainder.indexOf('\n')
      while (newlineAt !== -1) {
        const rawLine = remainder.slice(0, newlineAt)
        remainder = remainder.slice(newlineAt + 1)
        const error = parseLine(rawLine, (value) => this.push(value))
        if (error !== undefined) {
          callback(error) // destroys the stream
          return
        }
        newlineAt = remainder.indexOf('\n')
      }
      callback()
    },
    flush(callback) {
      // decoder.end() releases any buffered partial multi-byte sequence.
      remainder += decoder.end()
      if (remainder !== '') {
        const error = parseLine(remainder, (value) => this.push(value))
        if (error !== undefined) {
          callback(error)
          return
        }
      }
      callback()
    },
  })
}

/**
 * Async-iterate the parsed values of an NDJSON source stream.
 *
 * `.pipe()` alone doesn't forward source errors to the parser, so we bridge
 * them explicitly; the `finally` destroys the source on early break/return or
 * on error, so nothing leaks — the same guarantees `stream.pipeline` gives.
 */
export async function* readNdjson(source: Readable): AsyncGenerator<unknown> {
  const parser = createNdjsonParser()
  source.on('error', (err: Error) => parser.destroy(err))
  source.pipe(parser)
  try {
    yield* parser as AsyncIterable<unknown>
  } finally {
    source.destroy()
  }
}

/**
 * Serialize an iterable of values into an NDJSON byte stream, lazily.
 * `Readable.from` over a generator gives backpressure for free: the generator
 * is only pulled when the consumer wants more.
 */
export function writeNdjson(objects: Iterable<unknown>): Readable {
  function* serialize(): Generator<string> {
    for (const value of objects) {
      const line = JSON.stringify(value)
      if (line === undefined) {
        throw new TypeError(`Value is not JSON-serializable: ${String(value)}`)
      }
      yield `${line}\n`
    }
  }
  return Readable.from(serialize(), { objectMode: false })
}
