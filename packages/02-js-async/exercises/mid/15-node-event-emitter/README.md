# 15 — Node's EventEmitter (use it correctly)

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: `node:events`, `events.once`, the `'error'` convention, listener lifecycle, back-pressure signals

## Statement

Exercise 14 builds an emitter from scratch. In real Node code you almost never do that —
you `extend EventEmitter` and lean on the battle-tested built-in. Using it *correctly* is
its own skill: knowing that an `'error'` event with no listener **throws**, bridging
events to promises with `events.once`, cleaning up listeners, and respecting the
max-listeners warning.

Build a small domain module on top of Node's `EventEmitter`: a `DownloadManager` that a
consumer drives and observes.

```js
import { DownloadManager, waitForComplete } from './index.js'

const dl = new DownloadManager(4)          // 4 chunks
dl.on('start', (total) => console.log('start', total))
dl.on('progress', (pct) => console.log(pct + '%'))

const done = waitForComplete(dl)           // Promise, via events.once
dl.begin()
dl.advance(); dl.advance(); dl.advance(); dl.advance()
console.log(await done)                    // { chunks: 4 }
```

## Requirements

1. `class DownloadManager extends EventEmitter` (from `node:events`).
   - Constructor `(totalChunks, options?)`: `totalChunks` must be a positive integer
     (else `RangeError`). `options.maxListeners`, when given, is passed to
     `setMaxListeners` so consumers can register many observers without the default
     10-listener leak warning.
2. `begin()` emits `'start'` with `totalChunks`; returns `this`.
3. `advance()` records one received chunk, emits `'progress'` with the integer percent
   complete (`Math.round(received / total * 100)`), and — on the final chunk — emits
   `'complete'` with a result object `{ chunks: totalChunks }`. Returns the percent.
4. `fail(err)` emits `'error'` with `err`. Per Node's convention, if **no** `'error'`
   listener is registered this **throws** `err`; with a listener it is delivered normally.
5. `waitForComplete(manager)` returns a `Promise` that resolves with the `'complete'`
   payload, built on **`events.once(manager, 'complete')`**. (Because `events.once`
   also watches `'error'`, the promise rejects if the download errors first.)
6. Consumers must be able to use `.on`, `.once`, and `.off`/`removeListener` normally.

## Edge cases you must handle

- `fail(err)` with **no** `'error'` listener → throws `err`.
- `fail(err)` **with** an `'error'` listener → delivered, no throw.
- `waitForComplete` resolves with the exact `'complete'` payload (`events.once` returns
  the emitted args as an array — unwrap the first).
- `waitForComplete` rejects if `'error'` is emitted before `'complete'`.
- `'progress'` fires once per `advance()`, in order, with monotonically rising percent.
- `advance()` returns the integer percent (`Math.round`ed, e.g. 3 chunks → 33, 67, 100)
  and never exceeds 100 — advancing past the last chunk stays at 100%.
- A listener removed via `.off`/`removeListener` stops receiving events.
- `setMaxListeners` (via `options.maxListeners`) is reflected by `getMaxListeners()`.

## Constraints

- Use Node's built-in `EventEmitter` and `events.once` — do **not** hand-roll an emitter.
- No leaked listeners or unhandled `'error'`/rejections (the suite must run clean).
- `import { EventEmitter, once } from 'node:events'`.

## Example

```js
const dl = new DownloadManager(2)
const errors = []
dl.on('error', (e) => errors.push(e.message))
dl.fail(new Error('disk full')) // delivered (listener present), no throw
// errors → ['disk full']

const dl2 = new DownloadManager(2)
dl2.fail(new Error('boom'))      // THROWS — no 'error' listener
```

## What a strong answer looks like

- Knows the `'error'` convention cold: an unheard `'error'` must be loud, so Node throws;
  says "that's why you always attach an error listener" unprompted.
- Bridges event → promise with `events.once`, and knows it returns the emitted args as an
  **array** and auto-rejects on `'error'` — no manual listener wiring, no leak.
- Reaches for `setMaxListeners` (or explains the default-10 `MaxListenersExceededWarning`)
  instead of ignoring the warning when many observers are expected.
- Validates `totalChunks` up front; emits well-typed payloads (percent as an integer,
  a structured `complete` result).
- Cleans up: no dangling listeners, no unhandled rejection when the download errors.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/15-node-event-emitter` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/15-node-event-emitter` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
