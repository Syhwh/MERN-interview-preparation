# 06 — Buffers & Streams Basics

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: Buffer, UTF-8 encoding, node:stream, Transform, async iteration, backpressure

**Feeds**: `senior/01-streams-pipeline` — the same chunk-tearing model, one rung down:
here you split lines and copy bytes; there you add JSON parsing, error line numbers,
`null` semantics, and async-generator plumbing on top of exactly these skills.

## Statement

Every Node service that touches a socket, a file, or an HTTP body eventually meets the
same two facts: **bytes are not characters**, and **chunk boundaries are arbitrary**. A
multi-byte UTF-8 character can be cut in half between two chunks; a "line" can arrive in
five pieces; a fast producer can flood a slow consumer if nobody applies backpressure.

This exercise is the ground floor for all of that — four small, usage-level functions on
`node:stream` and `Buffer`:

```ts
concatChunks(chunks: Buffer[]): Buffer
utf8Length(s: string): number
collectStream(readable: Readable): Promise<Buffer>
lineSplitter(): Transform
copyWithBackpressure(src: Readable, dst: Writable): Promise<void>
```

Use the platform (`Buffer`, `StringDecoder`, `stream.pipeline`, async iteration) — the
goal is knowing which built-in solves each problem, not reimplementing them.

## Requirements

1. **`concatChunks(chunks)`** — return one new `Buffer` containing all bytes in order.
   - `[]` → a zero-length Buffer.
   - Throws `TypeError` if `chunks` is not an array or any element is not a Buffer.
   - The result never aliases an input: mutating it must not change any input chunk.
2. **`utf8Length(s)`** — the number of **bytes** `s` occupies encoded as UTF-8.
   - This is not `s.length` (UTF-16 code units). Pinned: `'é'` → 2, `'€'` → 3,
     `'😀'` → 4 (while `'😀'.length === 2`).
   - Throws `TypeError` on non-string input.
3. **`collectStream(readable)`** — drain a byte-mode Readable into a single Buffer.
   - Consume with **`for await…of`** — attaching `'data'` listeners is off the table.
   - Buffer chunks are concatenated as-is; string chunks are UTF-8 encoded.
   - Empty stream → zero-length Buffer. A stream error rejects the promise with that
     error. A chunk that is neither Buffer nor string rejects with `TypeError`.
4. **`lineSplitter()`** — a `Transform`: byte chunks in (Buffer or string writes), one
   **string per `'\n'`-delimited line** out (`readableObjectMode: true`), newline
   stripped.
   - Chunk boundaries mean nothing: a line split across any number of chunks is
     emitted once, complete.
   - **Never emit a torn character**: a multi-byte UTF-8 character split across a
     chunk boundary must come out intact — no `U+FFFD` for valid input. How you
     achieve this is up to you.
   - Blank lines are emitted as `''`. A trailing line without a final newline is
     emitted on end; input ending in `'\n'` emits no extra empty line.
   - Input that ends mid-character (a truncated sequence, not a boundary) decodes to
     `'�'` on flush — defined and tested.
5. **`copyWithBackpressure(src, dst)`** — copy every byte from `src` to `dst` in order,
   end `dst`, resolve once `dst` has finished.
   - **Backpressure is the point**: against a slow `dst` with a tiny `highWaterMark`,
     `src` must pause — the bytes in flight (produced but not yet consumed) stay
     bounded at a few chunks, never the whole input.
   - If either stream errors the promise rejects with that error and the other stream
     is destroyed (no leaked handles, no half-open pipes).

## Edge cases you must handle

- `concatChunks([])`, and a non-Buffer element → `TypeError`
- `utf8Length` on multi-byte characters (2-, 3-, and 4-byte sequences)
- `collectStream` on an empty stream, an erroring stream, and a non-byte chunk
- A line split across chunk boundaries
- A multi-byte UTF-8 character (e.g. `😀`, 4 bytes) split across two Buffer chunks
- The entire input delivered one byte at a time
- Trailing line without a newline → emitted on end; trailing `'\n'` → no empty line
- A truncated UTF-8 sequence at end of input → `'�'` on flush
- Slow writer with `highWaterMark` of one chunk → in-flight bytes stay bounded
- Error in `src` or `dst` during a copy → rejection + the other side destroyed

## Constraints

- Node built-ins only (`node:stream`, `node:buffer`, `node:string_decoder`) — no npm deps.
- Usage-level: reach for `StringDecoder` and `stream.pipeline` rather than hand-rolling
  a UTF-8 decoder or your own drain/resume loop (a manual loop is acceptable for
  `copyWithBackpressure` if it genuinely honors `write()`'s return value).
- `lineSplitter` holds at most the current partial line — never the whole input.
- No `'data'` event listeners in `collectStream`.

## Example

```ts
utf8Length('😀')                    // 4  ('😀'.length is 2)
concatChunks([Buffer.from('a'), Buffer.from('b')]).toString() // 'ab'

const splitter = lineSplitter()
const raw = Buffer.from('x😀y\nz\n')
splitter.write(raw.subarray(0, 3))  // cuts 😀 in half
splitter.write(raw.subarray(3))
splitter.end()
// readable side emits: 'x😀y', then 'z' — never a � replacement char

await collectStream(Readable.from(['hé', 'llo'])) // <Buffer 68 c3 a9 6c 6c 6f>
await copyWithBackpressure(fastSource, slowSink)  // src pauses; nothing balloons
```

## Run

- `pnpm vitest run packages/04-node-express/exercises/mid/06-buffers-and-streams` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/mid/06-buffers-and-streams` verifies the reference.
