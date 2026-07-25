# Solution notes — Resilient Pipeline

## Approach

Three layers, one dependency direction, wired over the real wire:

```
runWorkload ──▶ createQueue ──▶ createClient ──▶ fetchImpl ──▶  POST /links
 (batch, in     (bounds the      (validates       (injectable    (createService:
  input order)   wire, owns       responses vs      wire — tests   idempotent store
                 retry+backoff)   the contract)     wrap it)       + on-contract I/O)
                                      │                                  │
                                      └──────────  contract.ts  ─────────┘
                                        (zod schemas = the single truth)
```

`contract.ts` owns both runtime validation and the static types: the service parses the
request body and serializes success through `LinkSchema`; the client parses every
response through it. Neither side declares a shape of its own, so a drifted body is
caught structurally.

**The service is idempotent by natural key (the URL).** `createLinkStore` keeps a
`url → record` index beside the `code → record` map; `save(url)` is a lookup that returns
the existing record when the URL is already known, and mints a new base62 code only for a
genuinely new URL. Crucially the check-and-insert is **synchronous** — no `await` between
the lookup and the write — so two concurrent creates of the same URL cannot both pass the
lookup. The optional `processingDelayMs` sits *after* the commit precisely to prove this:
it widens the response window without widening the check-then-insert window.

**The queue bounds the wire, retries included.** `createQueue` runs each job's retry loop
*inside* the occupied slot: `active` is decremented only after `runWithRetries` fully
settles, so a job holds its slot across every backoff wait. The consequence is the whole
point of Fork 2 — `concurrency` is exactly the number of requests that can be on the wire,
even while other jobs are mid-retry. No separate gate is needed.

**The client validates responses and never throws.** `createClient` classifies every
outcome into a `CreateOutcome`: network failure (`status 0`), HTTP error (the service's
`ApiError` message), contract violation (`status -1` — a 2xx whose body fails
`LinkSchema`), or a validated record. `runWorkload` maps each request to one
`queue.add`, turns a non-ok result into a throw so the queue retries it, and on final
exhaustion converts the carried status back into an `ok: false` outcome. The batch is
therefore total: one poisoned request degrades to one failed outcome, never a rejected
`Promise.all`.

## Key decisions & tradeoffs

- **Idempotency = natural key (Fork 1).** The URL *is* the resource's identity for a
  shortener, so a repeat create is correctly a merge, and no client cooperation (or token
  store with its own expiry) is needed. The tradeoff: it only dedupes semantically
  identical creates — an operation with no natural key would need the explicit-token
  branch, where the client must generate the token once and reuse it across retries.
- **Hold the slot across backoff (Fork 2).** Bounding the wire falls out of the slot count
  for free, which is why the concurrency invariant holds *while jobs retry*. The cost is
  head-of-line blocking under heavy partial failure; releasing the slot would raise
  throughput but demands a second waiting state and an independent in-flight gate.
- **Retry-then-give-up on every failure class, uniformly.** A deterministic contract
  violation is retried too (wastefully) before it surfaces — simpler than a
  per-class retryable predicate, and harmless because idempotency makes the repeat POST
  free. A production version would mark 4xx and contract violations non-retryable.
- **`CreateOutcome` instead of throwing.** Lost responses and validation failures are
  expected outcomes in a flaky pipeline, not exceptions; a union forces the caller to look
  at `ok` before touching `record`.

## Complexity

Per request: O(1) store ops (two Map lookups/inserts), plus zod parse cost O(body size)
on both the request and the response. The queue is O(1) amortized per job (a shift off a
pending array). The batch is O(n) in requests with at most `concurrency` on the wire at
once and at most `retries + 1` attempts each, so worst-case attempts are bounded at
`n × (retries + 1)`.

## What interviewers probe next

- *"Your idempotency is in-memory — what happens across two service instances?"* The
  `url → record` map must move to shared storage with a uniqueness constraint (a unique
  index on the URL, or `INSERT … ON CONFLICT DO NOTHING RETURNING`), so the dedupe is the
  database's atomicity rather than the event loop's. The token branch needs the same:
  a persisted `idempotency_key → response` table.
- *"Holding the slot through backoff stalls the queue — when does that bite?"* When
  backoffs are long relative to request time and the failure rate is high: a handful of
  retrying jobs starve fresh ones. The fix is Fork 2's release branch — return the slot
  during backoff, re-compete when the timer fires — plus an independent in-flight gate so
  re-entry can't breach the ceiling.
- *"How do you keep the client and service contracts from drifting?"* Publish
  `contract.ts` as a versioned package (or generate from OpenAPI), evolve additively, and
  run the client against the service in CI — which is exactly what this test suite does.
- *"Is retrying a lost-response create always safe?"* Only because create is idempotent.
  The moment an operation isn't (a charge, a decrement), the retry needs an idempotency
  token the server dedupes on — the natural-key trick no longer applies.
