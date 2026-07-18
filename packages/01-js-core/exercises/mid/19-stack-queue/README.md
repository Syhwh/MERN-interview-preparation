# 19 — Stack, Queue, and MinStack

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: stacks, queues, amortized O(1), auxiliary structures, invariants

## Statement

Stacks and queues are the two workhorse linear structures — LIFO and FIFO. They're easy
to get *working* and easy to get *slow*: a queue built on `array.shift()` is O(n) per
dequeue, which quietly turns a hot loop quadratic. This exercise asks for all three with
their real complexity guarantees, including a `MinStack` that reports its minimum in O(1).

Implement three classes.

## Requirements

### `Stack` (LIFO)
1. `push(value)` — add to the top. 2. `pop()` — remove/return the top (or `undefined` if
empty). 3. `peek()` — return the top without removing (or `undefined`). 4. `isEmpty()` —
boolean. 5. `get size`.

### `Queue` (FIFO)
1. `enqueue(value)` — add to the back. 2. `dequeue()` — remove/return the front (or
`undefined`). 3. `peek()` — return the front without removing (or `undefined`).
4. `isEmpty()` — boolean. 5. `get size`. **`dequeue` must be O(1) amortized** — do **not**
use `array.shift()` naively (that's O(n)). Use two stacks or a moving head index.

### `MinStack` (LIFO + O(1) min)
1. `push(value)`, `pop()`, `peek()` as a normal stack. 2. `getMin()` — the current minimum
of all elements, in **O(1)** (or `undefined` if empty). All four operations are O(1).

## Edge cases you must handle

- `pop()` / `peek()` / `dequeue()` on an empty structure return `undefined` (no throw).
  A **stored `undefined`** reads back as `undefined` too — `size` (not the return value)
  tells an empty structure from one holding `undefined`. Values are held by reference,
  never cloned.
- `peek()` is a non-mutating read: calling it repeatedly returns the same top/front and
  leaves `size` unchanged.
- `isEmpty()` / `size` stay correct across interleaved operations.
- `Queue`: alternating enqueue/dequeue keeps working and stays amortized O(1) (no O(n)
  shift). At scale (200k ops) a naive `array.shift()` queue goes quadratic and times out.
- `MinStack` reports the minimum in **O(1)** even at scale (200k) — no scanning. It handles
  **negative** minima, and with duplicate minima, popping one copy keeps the min correct
  while another copy remains.
- `MinStack.getMin()` updates correctly as elements are popped back off.

## Constraints

- No external libraries. Plain modern JS (ESM).
- `Queue.dequeue` must not be O(n) per call — document your amortized-O(1) technique in
  code comments / SOLUTION.md.
- `MinStack` must not scan its contents to find the min — keep an auxiliary structure so
  `getMin` is O(1).

## Example

```js
const s = new Stack()
s.push(1); s.push(2)
s.peek()   // 2
s.pop()    // 2
s.size     // 1

const q = new Queue()
q.enqueue('a'); q.enqueue('b')
q.dequeue()  // 'a'  (O(1) amortized)
q.peek()     // 'b'

const m = new MinStack()
m.push(3); m.push(1); m.push(2)
m.getMin() // 1
m.pop()    // 2
m.getMin() // 1
m.pop()    // 1
m.getMin() // 3
```

## What a strong answer looks like

- Builds `Queue` on **two stacks** (inbox/outbox) or a **head index**, so `dequeue` is
  amortized O(1) — and can explain why each element is moved at most once (the amortized
  argument).
- Never reaches for `array.shift()` in the queue, and knows why it's O(n).
- Implements `MinStack` with a parallel "min-so-far" stack (push `min(value, currentMin)`
  alongside each element), so `getMin` is a single read and duplicate minima are handled
  for free — rather than a separate strictly-decreasing stack that needs careful
  equal-value bookkeeping.
- Returns `undefined` (not an exception) for empty-structure reads, consistently.
- Keeps `size`/`isEmpty` derived from the underlying storage so they can't drift.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/19-stack-queue` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/19-stack-queue` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
