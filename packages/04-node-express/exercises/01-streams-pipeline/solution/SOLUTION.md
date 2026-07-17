# Solution notes — NDJSON Streams Pipeline

## Approach

Three layers, each doing one job:

1. **Byte → string, statefully.** A `StringDecoder` sits at the writable edge. When a
   chunk ends mid-way through a multi-byte UTF-8 sequence, `decoder.write()` holds the
   partial bytes back and prepends them to the next chunk — so a `😀` split across two
   Buffers decodes correctly. `decoder.end()` is called in `_flush` to release anything
   still buffered. This is the part `chunk.toString('utf8')` silently gets wrong.

2. **String → lines.** A single `remainder` string carries the unfinished line between
   chunks. Each `_transform` scans for `\n` with `indexOf` and slices lines off the
   front — work proportional to the chunk, and memory bounded by the longest line, not
   the whole input. `\r\n` is handled by trimming one trailing `\r` per line (cheaper
   and clearer than a regex split). Line numbering happens here, before the skip-blank
   check, so error messages count physical lines the way an editor does.

3. **Line → value.** `JSON.parse` per non-blank line. A parse failure is returned as an
   `Error` value and handed to `callback(error)` — the idiomatic way to fail a
   Transform: it destroys the stream, rejects any async iterator, and propagates
   through `pipeline`/`compose`. The message carries the 1-based line number and a
   truncated snippet, which is what makes the error actionable at 3 a.m.

`readNdjson` is `yield* compose(source, parser)`: `compose` gives pipeline semantics
(error propagation both ways, teardown on early consumer exit) with an async-iterable
result. `writeNdjson` is `Readable.from` over a generator — lazy and
backpressure-aware with zero manual `_read` bookkeeping.

## Key decisions & tradeoffs

- **`StringDecoder` vs `TextDecoder(stream: true)`**: both are correct; `StringDecoder`
  is the Node-native tool and needs no options threading. Worth being able to name both.
- **`callback(error)` vs `this.destroy(error)`/`throw`**: throwing inside `_transform`
  works in modern Node but conflates sync exceptions with stream failure; passing the
  error to the callback is the documented contract and keeps the error path explicit.
- **Errors as return values internally** (`parseLine` returns `Error | undefined`):
  avoids try/catch flow control at the call sites and makes "stop on first error"
  obvious in the loop.
- **Blank lines skipped but counted**: skipping without counting would make reported
  line numbers drift from what the user sees in their file — a classic operability bug.
- **`null` rows destroy the stream**: `push(null)` is the objectMode end-of-stream
  signal, so a JSON `null` line literally cannot be emitted. The alternatives are
  silent truncation (a data-loss bug), skipping (silent data loss again), or a
  sentinel/wrapper object (pushes complexity onto every consumer). A loud, documented
  error is the only honest option at this API shape.
- **Bridging `.pipe()` instead of bare piping**: `.pipe()` does not forward source
  errors to the destination, and an abandoned iterator would leak the source. The
  reference bridges the source's `error` to `parser.destroy()` and destroys the source
  in a `finally`, reproducing what `stream.compose`/`stream.pipeline` give you — used
  here because `compose` isn't in every `@types/node` line yet; on a runtime that has it
  typed, `yield* compose(source, parser)` is the one-liner equivalent.
- **Backpressure is inherited, not implemented**: `Transform` already pauses its
  writable side when the readable side's buffer is full; the only way to break it is to
  buffer whole inputs yourself — which the remainder-only design avoids.

## Complexity

- Time: O(total bytes) overall; each byte is decoded once and scanned once.
- Space: O(longest line) — the remainder plus the decoder's ≤3 buffered bytes.

## What interviewers probe next

- *"What exactly goes wrong without `StringDecoder`?"* — `Buffer.prototype.toString`
  replaces the dangling partial sequence with U+FFFD in one chunk and misdecodes the
  continuation bytes in the next; data is corrupted, not lost, so it slips past tests
  that only use ASCII.
- *"What if one line is 2 GB?"* — The remainder grows unboundedly; a production parser
  adds a `maxLineLength` option and destroys with a clear error when exceeded.
- *"Why does the parser emit objects but accept bytes?"* — `readableObjectMode: true`
  with a byte-mode writable side; and in objectMode the readable `highWaterMark` counts
  objects (default 16), not bytes — a common source of surprise memory usage when
  objects are large.
- *"Recover-and-continue instead of destroy?"* — Emit `{ line, error }` records or a
  paired 'skip' event; the choice is a contract decision (at-most-once vs best-effort
  ingestion), which is why the current behavior is documented rather than accidental.
