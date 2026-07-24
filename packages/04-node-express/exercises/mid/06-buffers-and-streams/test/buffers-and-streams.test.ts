import { Readable, Writable, type Transform } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { collectStream, concatChunks, copyWithBackpressure, lineSplitter, utf8Length } from '../src/index.js'

/** Drain an objectMode stream (e.g. the lineSplitter) into an array. */
async function collect(source: AsyncIterable<unknown>): Promise<unknown[]> {
  const items: unknown[] = []
  for await (const item of source) items.push(item)
  return items
}

/** Feed chunks into a fresh lineSplitter and return every emitted line. */
function splitChunks(chunks: ReadonlyArray<Buffer | string>): Promise<unknown[]> {
  const splitter: Transform = lineSplitter()
  const lines = collect(splitter)
  for (const chunk of chunks) splitter.write(chunk)
  splitter.end()
  return lines
}

/** Slice a Buffer into 1-byte chunks — the worst-case chunking a socket can produce. */
function oneByteChunks(raw: Buffer): Buffer[] {
  return Array.from({ length: raw.length }, (_, i) => raw.subarray(i, i + 1))
}

describe('concatChunks', () => {
  it('concatenates multiple buffers, bytes in order', () => {
    const result = concatChunks([Buffer.from('hel'), Buffer.from('lo '), Buffer.from('node')])
    expect(result.toString('utf8')).toBe('hello node')
  })

  it('returns a zero-length Buffer for an empty array', () => {
    const result = concatChunks([])
    expect(Buffer.isBuffer(result)).toBe(true)
    expect(result.length).toBe(0)
  })

  it('returns an independent Buffer — mutating the result never touches the inputs', () => {
    const input = Buffer.from('abc')
    const result = concatChunks([input])
    result[0] = 0x7a // 'z'
    expect(input.toString('utf8')).toBe('abc')
  })

  it('throws TypeError when an element is not a Buffer', () => {
    expect(() => concatChunks([Buffer.from('ok'), 'nope' as unknown as Buffer])).toThrow(TypeError)
  })

  it('throws TypeError when the argument is not an array', () => {
    expect(() => concatChunks('abc' as unknown as Buffer[])).toThrow(TypeError)
  })
})

describe('utf8Length', () => {
  it('equals .length for pure ASCII', () => {
    expect(utf8Length('hello')).toBe(5)
    expect(utf8Length('')).toBe(0)
  })

  it('counts bytes, not chars: é is 2 bytes, € is 3, 😀 is 4', () => {
    expect(utf8Length('é')).toBe(2)
    expect(utf8Length('€')).toBe(3)
    expect(utf8Length('😀')).toBe(4)
  })

  it('diverges from .length on non-ASCII ("😀".length is 2, but 4 bytes)', () => {
    expect('😀'.length).toBe(2)
    expect(utf8Length('😀')).toBe(4)
    expect(utf8Length('héllo 😀')).toBe(11) // 4 ascii + 2 + 1 space + 4
  })

  it('throws TypeError on non-string input', () => {
    expect(() => utf8Length(42 as unknown as string)).toThrow(TypeError)
    expect(() => utf8Length(Buffer.from('x') as unknown as string)).toThrow(TypeError)
  })
})

describe('collectStream', () => {
  it('collects Buffer chunks into one Buffer, bytes in order', async () => {
    const source = Readable.from([Buffer.from('ab'), Buffer.from('cd'), Buffer.from('ef')], {
      objectMode: false,
    })
    const result = await collectStream(source)
    expect(result.toString('utf8')).toBe('abcdef')
  })

  it('encodes string chunks as UTF-8', async () => {
    const source = Readable.from(['héllo ', '😀'], { objectMode: false })
    const result = await collectStream(source)
    expect(result.toString('utf8')).toBe('héllo 😀')
    expect(result.length).toBe(11)
  })

  it('resolves to a zero-length Buffer for an empty stream', async () => {
    const result = await collectStream(Readable.from([], { objectMode: false }))
    expect(Buffer.isBuffer(result)).toBe(true)
    expect(result.length).toBe(0)
  })

  it('reassembles bytes of a multi-byte char split across chunks', async () => {
    const raw = Buffer.from('a😀b')
    const source = Readable.from([raw.subarray(0, 3), raw.subarray(3)], { objectMode: false })
    const result = await collectStream(source)
    expect(result.equals(raw)).toBe(true)
    expect(result.toString('utf8')).toBe('a😀b')
  })

  it('rejects when the stream errors', async () => {
    async function* failing(): AsyncGenerator<Buffer> {
      yield Buffer.from('partial')
      throw new Error('source exploded')
    }
    await expect(collectStream(Readable.from(failing(), { objectMode: false }))).rejects.toThrow(
      'source exploded',
    )
  })

  it('rejects with TypeError when a chunk is neither Buffer nor string', async () => {
    const source = Readable.from([{ not: 'bytes' }], { objectMode: true })
    await expect(collectStream(source)).rejects.toThrow(TypeError)
  })
})

describe('lineSplitter', () => {
  it('splits a single chunk into lines, newline stripped', async () => {
    await expect(splitChunks(['one\ntwo\nthree\n'])).resolves.toEqual(['one', 'two', 'three'])
  })

  it('input ending with \\n emits no trailing empty line', async () => {
    await expect(splitChunks(['a\nb\n'])).resolves.toEqual(['a', 'b'])
  })

  it('emits blank lines as empty strings', async () => {
    await expect(splitChunks(['a\n\nb\n'])).resolves.toEqual(['a', '', 'b'])
  })

  it('emits a trailing line without a final newline on end', async () => {
    await expect(splitChunks(['a\ntail'])).resolves.toEqual(['a', 'tail'])
  })

  it('empty input emits nothing and ends cleanly', async () => {
    await expect(splitChunks([])).resolves.toEqual([])
  })

  it('accepts string writes as well as Buffers', async () => {
    await expect(splitChunks(['a\nb', Buffer.from('c\nd\n')])).resolves.toEqual(['a', 'bc', 'd'])
  })

  it('reassembles a line split across chunk boundaries', async () => {
    await expect(splitChunks(['first li', 'ne\nseco', 'nd line\n'])).resolves.toEqual([
      'first line',
      'second line',
    ])
  })

  it('never emits a torn character: multi-byte UTF-8 char split across chunks', async () => {
    const raw = Buffer.from('x😀y\n')
    // 😀 encodes as f0 9f 98 80 — cut two bytes into the sequence.
    const splitAt = raw.indexOf(0xf0) + 2
    const lines = await splitChunks([raw.subarray(0, splitAt), raw.subarray(splitAt)])
    expect(lines).toEqual(['x😀y'])
    expect(lines[0]).not.toContain('�')
  })

  it('survives a 1-byte-chunk feed of multi-byte, multi-line input', async () => {
    const raw = Buffer.from('α\nβé😀\nplain')
    await expect(splitChunks(oneByteChunks(raw))).resolves.toEqual(['α', 'βé😀', 'plain'])
  })

  it('a sequence still incomplete at end of input decodes to U+FFFD on flush', async () => {
    const raw = Buffer.from('ok\n😀')
    // Keep only the first 2 of the emoji's 4 bytes — truncated input, not a chunk boundary.
    const truncated = raw.subarray(0, raw.indexOf(0xf0) + 2)
    await expect(splitChunks([truncated])).resolves.toEqual(['ok', '�'])
  })
})

describe('copyWithBackpressure', () => {
  const CHUNK_SIZE = 64
  const CHUNK_COUNT = 128 // 8 KiB total

  /** Byte-mode Writable with a tiny buffer that acks each write a tick later. */
  class SlowSink extends Writable {
    readonly chunks: Buffer[] = []

    constructor(private readonly onWrite?: () => void) {
      super({ highWaterMark: CHUNK_SIZE })
    }

    override _write(
      chunk: Buffer,
      _encoding: BufferEncoding,
      callback: (error?: Error | null) => void,
    ): void {
      this.onWrite?.()
      this.chunks.push(chunk)
      setImmediate(callback)
    }
  }

  function makeSource(onPull?: () => void): Readable {
    function* produce(): Generator<Buffer> {
      for (let i = 0; i < CHUNK_COUNT; i++) {
        onPull?.()
        yield Buffer.alloc(CHUNK_SIZE, i % 256)
      }
    }
    return Readable.from(produce(), { objectMode: false, highWaterMark: CHUNK_SIZE })
  }

  it('copies every byte in order and ends the destination', async () => {
    const sink = new SlowSink()
    await copyWithBackpressure(makeSource(), sink)
    const expected = Buffer.concat(
      Array.from({ length: CHUNK_COUNT }, (_, i) => Buffer.alloc(CHUNK_SIZE, i % 256)),
    )
    expect(Buffer.concat(sink.chunks).equals(expected)).toBe(true)
    expect(sink.writableFinished).toBe(true)
  })

  it('pauses the source against a slow sink: in-flight bytes stay bounded', async () => {
    let produced = 0
    let consumed = 0
    let maxLag = 0
    const sink = new SlowSink(() => {
      maxLag = Math.max(maxLag, produced * CHUNK_SIZE - consumed)
      consumed += CHUNK_SIZE
    })
    await copyWithBackpressure(
      makeSource(() => {
        produced += 1
      }),
      sink,
    )
    expect(sink.chunks.length).toBeGreaterThan(0)
    // src HWM + dst HWM + a few in-flight chunks. Unbounded buffering (ignoring
    // write()'s return value) pulls all 8 KiB immediately and blows way past this.
    expect(maxLag).toBeLessThanOrEqual(CHUNK_SIZE * 8)
  })

  it('rejects when the destination errors, and destroys the source', async () => {
    const src = makeSource()
    let writes = 0
    const sink = new (class extends Writable {
      override _write(
        _chunk: Buffer,
        _encoding: BufferEncoding,
        callback: (error?: Error | null) => void,
      ): void {
        writes += 1
        callback(writes >= 2 ? new Error('disk full') : null)
      }
    })({ highWaterMark: CHUNK_SIZE })
    await expect(copyWithBackpressure(src, sink)).rejects.toThrow('disk full')
    expect(src.destroyed).toBe(true)
  })

  it('rejects when the source errors, and destroys the destination', async () => {
    async function* failing(): AsyncGenerator<Buffer> {
      yield Buffer.from('one chunk')
      throw new Error('read failed')
    }
    const sink = new SlowSink()
    await expect(
      copyWithBackpressure(Readable.from(failing(), { objectMode: false }), sink),
    ).rejects.toThrow('read failed')
    expect(sink.destroyed).toBe(true)
  })
})
