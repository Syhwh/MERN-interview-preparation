# Solution notes — Buffers & Streams Basics

## Approach

Every function maps to one platform primitive — the exercise is knowing which:

- `concatChunks` → `Buffer.concat` after validating the array. `concat` always
  allocates a fresh Buffer, which is what makes the "result never aliases an input"
  guarantee free.
- `utf8Length` → `Buffer.byteLength(s, 'utf8')`. No encoding pass materializes a
  Buffer; it just counts.
- `collectStream` → `for await…of` over the Readable, pushing chunks into an array,
  one `Buffer.concat` at the end. Async iteration gives error propagation (stream
  `'error'` becomes a rejection) and cleanup (throwing mid-loop destroys the source)
  without any listener bookkeeping.
- `lineSplitter` → a `Transform` with `readableObjectMode: true` around two pieces of
  state: a `StringDecoder` and a string `remainder`. The decoder solves the torn
  character; the remainder solves the torn line.
- `copyWithBackpressure` → `stream.pipeline(src, dst)`. Pausing on a full writable,
  resuming on `'drain'`, ending `dst`, and destroying both sides on error is exactly
  pipeline's contract — one awaited call.

## Key decisions & tradeoffs

- **`StringDecoder` instead of `chunk.toString('utf8')`.** `toString` decodes each
  chunk in isolation: a 4-byte `😀` split 2+2 across chunks becomes two invalid halves
  → two `U+FFFD`s. `StringDecoder.write` holds back the trailing bytes of an
  incomplete sequence and prepends them to the next chunk — the torn character never
  becomes visible. `decoder.end()` in `flush` releases anything still buffered; at
  that point an incomplete sequence genuinely is malformed input, so `�` is correct.
- **Split lines in string space, after decoding.** Searching for `0x0a` in Buffer
  space also works (and avoids decode-then-slice), but then the partial-line
  remainder must be kept as bytes and the decoder applied per emitted line — more
  state for no observable difference at this scale. One decode path is simpler to
  verify.
- **The remainder is the only buffered state.** Each `transform` call does work
  proportional to its chunk plus the current partial line — the splitter never holds
  the whole input, so a 10 GB stream with regular newlines runs in constant memory.
- **`parseLine`-style error returns are not needed here** — unlike the senior NDJSON
  exercise, no per-line operation can fail, so `transform` never has to abort the
  stream. That is the deliberate difficulty gap.
- **`pipeline` over a hand-rolled loop.** A manual `'data'`/`pause`/`drain` dance is
  ~20 lines and easy to get subtly wrong (forgetting the `'drain'` re-arm, leaking
  the source on writer error). `pipeline` is the production answer; the manual
  version is worth being able to sketch (see probes below).
- **`collectStream` rejects `TypeError` on non-byte chunks** rather than coercing.
  Silently `String()`-ing an object would hide a wiring bug (someone piped an
  objectMode stream into a byte sink); failing loudly at the type boundary is the
  same instinct as the senior exercise's `null` rule.

## Complexity

- `concatChunks` / `collectStream`: O(total bytes) time and space — one final copy.
- `utf8Length`: O(length of `s`), zero allocation.
- `lineSplitter`: O(chunk + current partial line) per chunk; memory bounded by the
  longest line, not the input.
- `copyWithBackpressure`: O(total bytes) time; memory bounded by the two streams'
  `highWaterMark`s — that bound is the definition of backpressure working.

## What interviewers probe next

- *"What exactly does `write()` returning `false` mean, and what happens if you
  ignore it?"* — The writable's internal buffer passed its `highWaterMark`. Ignoring
  it still works — writes are never dropped — but everything queues in memory: the
  process balloons until the slow consumer catches up or the heap dies. `'drain'`
  says the buffer emptied; resume then.
- *"Sketch `copyWithBackpressure` without `pipeline`."* — `src.on('data', chunk => {
  if (!dst.write(chunk)) { src.pause(); dst.once('drain', () => src.resume()) } })`,
  plus `src.on('end', () => dst.end())` and error handlers both ways that destroy
  the opposite stream. The error/cleanup half is the part people forget — which is
  the argument for `pipeline`.
- *"Why does `'😀'.length` return 2?"* — JS strings are UTF-16 code units; astral
  characters take a surrogate pair. Bytes (UTF-8), code units (`.length`), and code
  points (`[...s].length`) are three different counts — HTTP `Content-Length` needs
  the first one, which is why `utf8Length` exists.
- *"When would you NOT use `StringDecoder`?"* — When you never need character
  semantics: pure byte copying (`copyWithBackpressure`), hashing, or protocols with
  byte-defined delimiters where you can split in Buffer space and decode whole
  payloads at the end. Decode at the last responsible moment.
