# Solution notes — delay / timeout / pollOnce

## Approach

- **`delay`** — `new Promise((resolve) => setTimeout(resolve, ms))`. The executor schedules
  the timer; when it fires, `resolve` is called with no argument, so the promise fulfills
  with `undefined`.
- **`timeout`** — race the input `promise` against a `clock` promise that rejects with
  `new Error('timeout')` after `ms`. `Promise.race` adopts whichever settles first: the
  promise's value/rejection, or the timeout. A `.finally(() => clearTimeout(timer))` clears
  the loser's timer so a won race leaves nothing pending.
- **`pollOnce`** — `new Promise((resolve) => setTimeout(() => resolve(check()), ms))`. `check`
  runs inside the callback, so it is deferred until `ms` has elapsed, and its return value
  becomes the resolution.

## Key decisions & tradeoffs

- **Race, don't poll, for a deadline.** `Promise.race` is the idiomatic timeout: no interval,
  no busy loop — the timer and the real promise compete and the first one wins.
- **Clear the loser.** Without `clearTimeout`, a promise that beats the deadline leaves the
  timeout timer alive. Harmless in production (it just rejects into the void) but a real leak:
  the fake-timer tests assert `getTimerCount() === 0` precisely to force this habit.
- **Reject with an `Error`, not a string.** Callers do `catch (e) { e.message }` and
  `instanceof Error` checks; a bare string breaks both.
- **The promise's own rejection wins if it is first.** `timeout` does not mask failures — it
  only *adds* a deadline. A promise that rejects at 30ms under a 100ms budget rejects with its
  own error.

## Complexity

- All three are O(1) setup, holding at most one timer each. `timeout` holds one timer that is
  cleared as soon as the race settles.

## What interviewers probe next

- *"What if `ms` is 0?"* — `setTimeout(fn, 0)` still defers to a later macrotask, so the
  timeout can fire even for a "0ms" budget if the promise resolves on a microtask later. Order
  is well-defined under fake timers.
- *"How do you turn this into repeated polling?"* — Loop: `pollOnce` (or `delay` + a check)
  until the condition holds, wrapped in a single overall `timeout`/deadline. That is
  mid/04-poll-until.
- *"Does `timeout` cancel the underlying work?"* — No. Promises are not cancellable; the slow
  operation still runs, you just stop waiting. Real cancellation needs an `AbortController`.
