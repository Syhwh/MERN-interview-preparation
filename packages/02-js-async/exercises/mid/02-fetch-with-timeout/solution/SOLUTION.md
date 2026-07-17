# Solution notes — withTimeout

## Approach

`Promise.race` between the underlying promise and a timeout promise that rejects with
a `TimeoutError` after `ms`. Whichever settles first wins. A `.finally` on the race
clears the timer on **every** outcome — success, underlying rejection, or timeout — so
no `setTimeout` ever leaks.

Accepting either a promise or a lazy `() => Promise` lets callers defer starting work
until the timeout is armed. `Promise.resolve(...)` normalizes non-promise inputs.

## Key decisions & tradeoffs

- **`TimeoutError` subclass** — a branded error lets callers distinguish "we gave up"
  from "the upstream failed" with `instanceof`, instead of string-matching messages.
- **Clear the timer in `finally`, not just the timeout branch** — the common case is
  the underlying promise winning; forgetting to clear leaves a live timer that keeps
  the event loop busy (and, under fake timers, shows up as a leaked timer).
- **Race does not cancel the loser** — the underlying promise keeps running after a
  timeout. JavaScript promises are not cancellable; true cancellation needs an
  `AbortSignal` threaded into the operation (the senior-tier extension).
- **`message ?? default`** — `??` (not `||`) so an empty-string message is still honored.

## Complexity

- O(1). One timer, one race.

## What interviewers probe next

- *"Does a timeout cancel the underlying fetch?"* — No. `Promise.race` only ignores the
  loser; the work continues. Use `AbortController`/`AbortSignal` for real cancellation.
- *"Why a custom error class instead of a plain Error?"* — Callers can branch on
  `instanceof TimeoutError` for retry/backoff logic without brittle message parsing.
- *"What if `ms` is 0 or negative?"* — `setTimeout` clamps to 0; the timeout wins on the
  next macrotask, which is usually the intended "fail fast" behavior.
