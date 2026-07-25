# 06 — Timers as Promises

**Difficulty**: junior · **Time box**: 25 min · **Topics**: setTimeout, promises, Promise.race, timeouts, timer cleanup

## Statement

`setTimeout` is callback-based; promises are not. This exercise bridges them: wrap a timer in
a promise, then use `Promise.race` to put a **time budget** on another promise. Racing a real
promise against a timer is the standard "give up after N ms" pattern you will reuse
everywhere (fetches, polls, health checks).

Implement three functions:

- `delay(ms)` — a promise that resolves (with `undefined`) after `ms`.
- `timeout(promise, ms)` — resolves with `promise`'s value if it settles within `ms`,
  otherwise rejects with `new Error('timeout')`.
- `pollOnce(check, ms)` — resolves with `check()`'s return value after `ms`.

## Signatures

```js
delay(ms: number): Promise<void>
timeout(promise: Promise<T>, ms: number): Promise<T>
pollOnce(check: () => T, ms: number): Promise<T>
```

## Requirements

1. `delay(ms)` returns a promise that fulfills with `undefined` after `ms`. Each call is
   independent.
2. `timeout(promise, ms)` uses `Promise.race`:
   - if `promise` settles first, adopt its outcome (resolve with its value, or reject with
     **its** rejection);
   - if `ms` elapses first, reject with `new Error('timeout')`.
3. `timeout` must **clear its own timer** once the race settles, so a promise that wins the
   race does not leave a pending timeout behind.
4. `pollOnce(check, ms)` resolves with `check()`'s result after `ms`. `check` must **not** be
   called before the delay elapses.

## Constraints

- No external libraries. Plain modern JS (ESM). Build promises with `new Promise(...)` and
  `Promise.race` — no `async`/`await` is required.
- Use `setTimeout` for the timing; pair every `setTimeout` you keep alive with a
  `clearTimeout` when it is no longer needed.
- The tests run under `vi.useFakeTimers()` and assert `vi.getTimerCount() === 0` after each
  case — a leaked timer fails the suite. This is the lesson, not an accident.

## Example

```js
await delay(1000)                 // resolves undefined after ~1s

const fast = delay(50).then(() => 'ok')
await timeout(fast, 100)          // 'ok' — the promise beat the 100ms budget

const slow = delay(500)
await timeout(slow, 100)          // rejects with Error('timeout') at 100ms

await pollOnce(() => 'status', 200) // 'status', after ~200ms
```

## What NOT to do

- Do **not** forget `clearTimeout`. `Promise.race([promise, clock])` alone leaves `clock`'s
  timer running when `promise` wins — a leak the tests catch.
- Do **not** call `check()` immediately in `pollOnce`. It runs *inside* the `setTimeout`
  callback, after `ms`.
- Do **not** swallow the promise's own rejection in `timeout`. If `promise` rejects before
  the deadline, the race must reject with that error — not with `'timeout'`.
- Do **not** reject with a bare string. Reject with `new Error('timeout')` so callers get a
  real `Error` (`.message === 'timeout'`).

## Feeds

**Feeds**: mid/04-poll-until — repeatedly polling on an interval until a condition holds,
with an overall timeout, is `delay` + `timeout` + `pollOnce` composed into a loop.

## Hints

<details>
<summary>Hint 1 — a timer as a promise</summary>

`new Promise((resolve) => setTimeout(resolve, ms))` fulfills after `ms`. For `pollOnce`, put
the work in the callback: `setTimeout(() => resolve(check()), ms)` — `check` does not run
until the timer fires.
</details>

<details>
<summary>Hint 2 — Promise.race for a deadline</summary>

`Promise.race([a, b])` settles as soon as the *first* of `a`/`b` settles, adopting that
outcome. Race the real `promise` against a timer promise that **rejects**:

```js
const clock = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
return Promise.race([promise, clock])
```
</details>

<details>
<summary>Hint 3 — cleaning up the loser</summary>

Whichever branch loses, its timer (or promise) is still out there. Capture the timer id and
clear it once the race settles:

```js
let timer
const clock = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms) })
return Promise.race([promise, clock]).finally(() => clearTimeout(timer))
```

`.finally` runs on both resolve and reject, so the timer is always cleared.
</details>

## Run

- `pnpm vitest run packages/02-js-async/exercises/junior/06-timers` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/junior/06-timers` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
