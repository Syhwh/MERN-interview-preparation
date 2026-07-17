# Solution notes — pollUntil

## Approach

Two independent timers with one shared `settled` guard:

1. A **deadline** `setTimeout(timeoutMs)` that rejects with a `TimeoutError`.
2. A per-poll **interval** timer that reschedules the next `attempt`.

`attempt` runs `await fn()` (which normalizes sync and async `fn` alike). On a thrown
error it rejects; on a truthy value it resolves; otherwise it schedules the next poll.
The `finish` helper clears **both** timers on any settle, so nothing leaks. The first
poll runs immediately — no initial `intervalMs` wait.

## Key decisions & tradeoffs

- **Deadline as its own timer**, not arithmetic on `Date.now()`, keeps the timeout
  decoupled from poll cadence — the operation fails at exactly `timeoutMs` regardless of
  where it lands between polls.
- **`settled` flag** guards the race where the deadline fires while an async `fn()` is
  still pending: when `fn` resolves late, we notice `settled` and drop the result.
- **`await fn()` for both sync and async** — `await` on a non-thenable is a single
  microtask, so one code path handles both without branching on the return type.
- **Truthiness is the signal**, so `0`, `''`, `null` all mean "keep polling" — matching
  the "until it returns truthy" contract exactly.
- **Chained `setTimeout`, not `setInterval`** — rescheduling after each poll settles
  prevents overlapping polls if `fn` is slow, and makes cleanup a single `clearTimeout`.

## Complexity

- O(1) state; at most two live timers at any moment.

## What interviewers probe next

- *"`setInterval` vs recursive `setTimeout`?"* — `setInterval` can stack calls if `fn` is
  slower than the interval; chained `setTimeout` waits for each poll to finish first.
- *"How would you add an `AbortSignal`?"* — Reject on `signal.abort`, clear both timers in
  the same `finish` path — the senior-tier extension.
- *"Off-by-one at the boundary?"* — The deadline fires at exactly `timeoutMs`; a poll
  scheduled for the same instant loses to the already-armed deadline, which is the
  documented behavior.
