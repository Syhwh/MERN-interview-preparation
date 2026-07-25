# Decision record — senior/03 Resilient Pipeline

This exercise hands you two design forks. State each choice **before** you implement,
then make the implementation match. The test suite accepts either branch of each fork —
it grades the invariant (one record; wire ceiling), not the mechanism.

---

## Fork 1 — Idempotency key: how does a retried create avoid a double-insert?

### The choice
When the wire loses a response *after* the server already committed, the client retries
the same create. What makes the retry collapse onto the first record instead of inserting
a second?

- **Natural key** — the resource is its own identity (here, the URL). The store indexes
  by it; a repeat create is a lookup that returns the existing record.
- **Explicit idempotency token** — the client generates a token once per logical
  operation and sends it (e.g. a header); the server dedupes by token.

### What each optimizes for
**Natural key** needs zero client cooperation and can never be defeated by a buggy retry
loop — but it only dedupes creates that are *semantically identical*. Two genuinely
distinct operations that happen to share the natural key would wrongly merge, and
operations with no natural key (a non-idempotent POST that means "do it again") can't use
it at all.

**Explicit token** dedupes *any* repeated operation, including ones with no natural key,
and lets the client express "these two calls are the same intent." The cost: the client
must generate the token **once per logical op and reuse it across every retry** — a fresh
token per attempt silently reintroduces the double-insert, and the server needs a
token→result store with its own expiry policy.

### Your choice and why
<Which one, and the constraint that drove it. If you pick the token: say where it is
generated and how you guarantee it survives a retry. If you pick the natural key: say what
the key is and why collisions on it are the *correct* merge, not a bug.>

### What would change your mind
<Do creates always carry a natural key? Are any operations in this pipeline non-idempotent
by nature? Is there a downstream that already assigns request ids you could reuse?>

### What breaks first
<Natural key: the first time two distinct intents share the key. Token: the first retry
loop that regenerates the token, or the token store growing unbounded — how would you
notice either?>

---

## Fork 2 — Does the queue's concurrency bound the outbound requests?

### The choice
A job may fail and sit in a backoff wait before its retry. During that wait, does it
**hold** its concurrency slot, or **release** it so another queued job can use the wire?

- **Hold the slot** — the queue's `concurrency` is exactly the number of requests that
  can be on the wire, retries included.
- **Release during backoff** — the slot runs another job while this one waits; the wire
  ceiling is then enforced somewhere other than the slot count.

### What each optimizes for
**Hold** makes the accounting trivial and the wire ceiling a direct consequence of the
slot count: nothing else has to guard it. The cost is throughput — a slot idles through
every backoff, so a few flaky requests stall healthy ones behind them.

**Release** keeps the wire busy under partial failure, but you now have a second waiting
state (waiting-for-retry vs waiting-for-slot) and you must bound outbound concurrency
independently — a backing-off job re-entering must not push the in-flight count over the
ceiling.

### Your choice and why
<The decision and the constraint. Note: the concurrency test measures in-flight requests
by instrumenting the wire — so whichever you pick, the ceiling must hold WHILE jobs are
retrying, not just on the first pass.>

### What would change your mind
<How flaky is the downstream? How long are backoffs relative to a request? Is the
downstream's own rate limit the real ceiling, in which case releasing needs its own gate?>

### What breaks first
<Hold: a burst of retrying requests starves fresh ones — head-of-line blocking. Release:
the moment a re-entering job races the in-flight count over the ceiling. How does each
show up in the wire instrumentation?>
