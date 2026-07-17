import { Readable, Writable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { text } from 'node:stream/consumers'
import { describe, expect, it, vi } from 'vitest'
import { createNdjsonParser, readNdjson, writeNdjson } from '../src/index.js'

/** Drain any async-iterable (the parser Transform, or readNdjson) into an array. */
async function collect(source: AsyncIterable<unknown>): Promise<unknown[]> {
  const items: unknown[] = []
  for await (const item of source) items.push(item)
  return items
}

/** Feed chunks into a fresh parser and return everything it emits. */
function parseChunks(chunks: ReadonlyArray<Buffer | string>): Promise<unknown[]> {
  const parser = createNdjsonParser()
  const items = collect(parser)
  for (const chunk of chunks) parser.write(chunk)
  parser.end()
  return items
}

/** objectMode Writable with a tiny buffer that acknowledges each write a tick later. */
class SlowSink extends Writable {
  readonly received: unknown[] = []

  constructor() {
    super({ objectMode: true, highWaterMark: 2 })
  }

  override _write(
    chunk: unknown,
    _encoding: BufferEncoding,
    callback: (error?: Error | null) => void,
  ): void {
    this.received.push(chunk)
    setImmediate(callback)
  }
}

describe('normal cases', () => {
  it('parses one object per line from a single chunk', async () => {
    await expect(parseChunks(['{"a":1}\n{"b":2}\n{"c":3}\n'])).resolves.toEqual([
      { a: 1 },
      { b: 2 },
      { c: 3 },
    ])
  })

  it('parses lines split across chunk boundaries', async () => {
    const chunks = ['{"id":1,"name', '":"ada"}\n{"id"', ':2,"name":"grace"}\n']
    await expect(parseChunks(chunks)).resolves.toEqual([
      { id: 1, name: 'ada' },
      { id: 2, name: 'grace' },
    ])
  })

  it('accepts \\r\\n line endings without leaking a stray \\r', async () => {
    await expect(parseChunks(['{"s":"x"}\r\n{"s":"y"}\r\n'])).resolves.toEqual([
      { s: 'x' },
      { s: 'y' },
    ])
  })

  it('skips empty and whitespace-only lines', async () => {
    await expect(parseChunks(['{"a":1}\n\n   \n\t\n{"b":2}\n'])).resolves.toEqual([
      { a: 1 },
      { b: 2 },
    ])
  })

  it('readNdjson yields parsed values from any Readable', async () => {
    const source = Readable.from(['{"x":1}\n{"x"', ':2}\n{"x":3}\n'], { objectMode: false })
    await expect(collect(readNdjson(source))).resolves.toEqual([{ x: 1 }, { x: 2 }, { x: 3 }])
  })

  it('writeNdjson serializes each value with a trailing newline', async () => {
    const output = await text(writeNdjson([{ a: 1 }, { b: 'two' }, [3], null]))
    expect(output).toBe('{"a":1}\n{"b":"two"}\n[3]\nnull\n')
  })

  it('round-trips write → read, including non-ASCII content', async () => {
    const values = [
      { user: 'héloïse', mood: '😀' },
      { nested: { arr: [1, 2, 3], ok: true } },
      42,
      'plain string',
    ]
    const roundTripped = await collect(readNdjson(writeNdjson(values)))
    expect(roundTripped).toEqual(values)
  })
})

describe('edge cases', () => {
  it('survives 1-byte chunk torture (\\r\\n, blank line, trailing line, all split)', async () => {
    const raw = Buffer.from('{"n":1}\n{"n":2}\r\n\n{"n":3}')
    const chunks = Array.from({ length: raw.length }, (_, i) => raw.subarray(i, i + 1))
    await expect(parseChunks(chunks)).resolves.toEqual([{ n: 1 }, { n: 2 }, { n: 3 }])
  })

  it('reassembles a multi-byte character split across two Buffer chunks', async () => {
    const raw = Buffer.from('{"face":"😀"}\n')
    // 😀 encodes as f0 9f 98 80 — cut two bytes into the sequence.
    const splitAt = raw.indexOf(0xf0) + 2
    const chunks = [raw.subarray(0, splitAt), raw.subarray(splitAt)]
    await expect(parseChunks(chunks)).resolves.toEqual([{ face: '😀' }])
  })

  it('emits a trailing line without a final newline on flush', async () => {
    await expect(parseChunks(['{"a":1}\n{"tail":true}'])).resolves.toEqual([
      { a: 1 },
      { tail: true },
    ])
  })

  it('empty input produces zero objects and a clean end', async () => {
    await expect(parseChunks([])).resolves.toEqual([])
  })

  it('input of only blank lines produces zero objects', async () => {
    await expect(parseChunks(['\n\r\n   \n'])).resolves.toEqual([])
  })

  it('invalid JSON destroys the stream with a 1-based line number', async () => {
    const parser = createNdjsonParser()
    const items = collect(parser)
    parser.write('{"ok":true}\n{oops\n{"never":1}\n')
    await expect(items).rejects.toThrow(/Invalid JSON on line 2/)
  })

  it('the error includes a snippet of the offending line', async () => {
    const parser = createNdjsonParser()
    const items = collect(parser)
    parser.write('{"ok":true}\n{oops\n')
    await expect(items).rejects.toThrow(/\{oops/)
  })

  it('values already consumed survive; nothing after the invalid line is emitted', async () => {
    const parser = createNdjsonParser()
    const seen: unknown[] = []
    const items = (async () => {
      for await (const item of parser) seen.push(item)
    })()
    parser.write('{"ok":1}\n')
    await vi.waitFor(() => expect(seen).toEqual([{ ok: 1 }]))
    parser.write('bad json\n{"never":1}\n')
    await expect(items).rejects.toThrow(/line 2/)
    expect(seen).toEqual([{ ok: 1 }])
  })

  it('a JSON null row destroys the stream (objectMode cannot carry null)', async () => {
    await expect(parseChunks(['{"a":1}\nnull\n'])).rejects.toThrow(/line 2/)
  })

  it('line numbers count skipped blank lines', async () => {
    const parser = createNdjsonParser()
    const items = collect(parser)
    parser.write('{"a":1}\n\n\nboom\n')
    await expect(items).rejects.toThrow(/Invalid JSON on line 4/)
  })

  it('an invalid trailing line errors on flush with the right line number', async () => {
    await expect(parseChunks(['{"a":1}\nnot json'])).rejects.toThrow(/Invalid JSON on line 2/)
  })

  it('parse errors propagate through readNdjson iteration', async () => {
    const source = Readable.from(['{"a":1}\n', 'nope\n'], { objectMode: false })
    await expect(collect(readNdjson(source))).rejects.toThrow(/Invalid JSON on line 2/)
  })

  it('writeNdjson errors on values JSON cannot represent', async () => {
    await expect(text(writeNdjson([{ ok: 1 }, undefined]))).rejects.toThrow(TypeError)
  })

  it('delivers every object in order under backpressure (slow sink, tiny highWaterMark)', async () => {
    const values = Array.from({ length: 50 }, (_, i) => ({ seq: i }))
    const ndjson = values.map((v) => `${JSON.stringify(v)}\n`)
    const sink = new SlowSink()
    await pipeline(Readable.from(ndjson, { objectMode: false }), createNdjsonParser(), sink)
    expect(sink.received).toEqual(values)
  })
})
