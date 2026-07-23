# 01 — NDJSON Streams Pipeline

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: node:stream, Transform, backpressure, UTF-8 decoding, async iteration

## Statement

Your ingestion service receives newline-delimited JSON (NDJSON) over sockets, files,
and HTTP bodies. The chunks it sees are arbitrary: a single line may arrive split
across three chunks, and a multi-byte UTF-8 character (an emoji in a user's display
name, say) may be split *mid-character* at a chunk boundary. Naïve `chunk.toString()`
concatenation corrupts exactly that case, and it shows up in production as mojibake
in one record out of ten million.

Build the parsing layer properly, on `node:stream`:

```ts
createNdjsonParser(): Transform
readNdjson(source: Readable): AsyncGenerator<unknown>
writeNdjson(objects: Iterable<unknown>): Readable
```

`createNdjsonParser()` is the core: a `Transform` that accepts arbitrary
`Buffer`/string chunks on its writable side and emits **one parsed value per NDJSON
line** on its readable side (objectMode). `readNdjson` wraps a source stream into an
async generator using `stream.pipeline`/`stream.compose` (so errors propagate and
early consumer exit tears the source down). `writeNdjson` is the inverse: serialize
an iterable of values into an NDJSON byte stream.

## Requirements

1. `createNdjsonParser()` returns a `Transform` with `readableObjectMode: true` that
   emits one `JSON.parse`d value per input line.
2. Lines may be split across chunk boundaries — including a **multi-byte UTF-8
   character split mid-chunk**. Decode with a stateful decoder (`string_decoder`);
   never `toString()` a partial buffer.
3. Both `\n` and `\r\n` line endings are accepted.
4. Empty and whitespace-only lines are skipped (they still count for line numbering).
5. A trailing line without a final newline is parsed and emitted on flush (`end()`).
6. Invalid JSON **destroys the stream** with an `Error` whose message includes the
   **1-based line number** (counting every physical line, including skipped blanks)
   and a snippet of the offending line. Format: `Invalid JSON on line <n>: <snippet>`
   (snippets longer than 40 chars are truncated with `…`).
7. A line containing JSON `null` also destroys the stream with an error naming the
   line number: in objectMode, `push(null)` *means end-of-stream*, so a `null` row is
   unrepresentable — failing loudly beats silently truncating the output.
8. `readNdjson(source)` yields each parsed value; errors from the source *or* the
   parser reject the iteration.
9. `writeNdjson(objects)` returns a byte-mode `Readable` producing
   `JSON.stringify(value) + '\n'` per value, serialized lazily (don't materialize
   the whole output). A value `JSON.stringify` cannot represent (e.g. `undefined`)
   errors the stream with a `TypeError`. (Writing `null` is fine — the limitation
   is only on the parsing side.)
10. The parser must respect backpressure end to end: piping into a slow `Writable`
    with a small `highWaterMark` still delivers every object, in order.

## Edge cases you must handle

- A line split across many chunks (down to 1-byte chunks)
- A multi-byte UTF-8 character (e.g. `😀`, 4 bytes) split across two Buffer chunks
- `\r\n` line endings — no stray `\r` in parsed strings
- Empty/whitespace-only lines skipped, but counted in line numbers
- Trailing line without newline → emitted on flush
- Invalid JSON mid-stream → destroy with line number + snippet; nothing after it is emitted
- Invalid JSON in the trailing (flush) line → same error semantics
- A `null` row → destroy with a clear error (objectMode streams cannot carry `null`)
- Empty input / input of only blank lines → zero objects, clean end
- Error propagation through `readNdjson` (iteration rejects)

## Constraints

- `node:stream`, `node:string_decoder` and other Node built-ins only — no npm deps.
- No unbounded buffering: hold at most the current partial line, not the whole input.
- Per-chunk work must be proportional to the chunk, not to everything seen so far.

## Example

```ts
const parser = createNdjsonParser()
parser.write(Buffer.from('{"user":"ada"}\n{"user":'))
parser.write(Buffer.from('"grace"}\n'))
parser.end()
// readable side emits: { user: 'ada' }, then { user: 'grace' }

for await (const row of readNdjson(createReadStream('events.ndjson'))) {
  // one parsed value at a time, backpressure-aware
}

writeNdjson([{ a: 1 }, { b: 2 }]) // stream of '{"a":1}\n{"b":2}\n'
```

## What a senior answer looks like

- Uses `StringDecoder` (or `TextDecoder` in streaming mode) so a split multi-byte
  character is held until its remaining bytes arrive — and flushes the decoder in
  `_flush`, not just the line remainder
- Keeps a single string remainder between chunks; scans for `\n` with `indexOf`
  instead of `split()`-ing the whole buffer repeatedly
- Fails via `callback(error)` in `_transform`/`_flush` — the idiomatic way to destroy
  a Transform — with an error message an on-call engineer can act on (line number,
  snippet)
- Builds `readNdjson` on `stream.compose`/`pipeline` rather than bare `.pipe()`, so
  source errors reach the consumer and early `break` destroys the source
- `writeNdjson` uses `Readable.from` over a generator — lazy, backpressure-aware,
  zero manual `_read` bookkeeping
- Knows that objectMode changes `highWaterMark` semantics (16 objects, not 16 KiB)
  and can explain how backpressure flows through the pipeline
- Spots the `push(null)`-is-EOF trap unprompted and turns it into a loud, documented
  failure instead of a silent truncation

## Run

- `pnpm vitest run packages/04-node-express/exercises/senior/01-streams-pipeline` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/senior/01-streams-pipeline` verifies the reference.
