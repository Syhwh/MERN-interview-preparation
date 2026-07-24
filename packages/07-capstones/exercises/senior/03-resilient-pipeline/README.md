# 03 — Resilient Pipeline

**Difficulty**: Senior / Staff-adjacent · **Time box**: 90 min · **Topics**: system integration, idempotency, bounded concurrency, retries over a real wire, response validation, design under an underdetermined spec

## Statement

A worker needs to register a batch of URLs with a link service — each URL turned
into a short link — and it has to do it *reliably* over a flaky network. This is the
job every backend eventually writes: a **queue** bounding how hard you hit a downstream,
a **typed client** that doesn't trust what comes back, and a **service** that can be
called the same way twice without duplicating state. Here you build all three and wire
them together, over real in-process sockets, with faults injected on the wire.

Unlike the other capstones, **this spec does not hand you the API.** It states what must
be *observably true* — the invariants below — and leaves the data model, the idempotency
strategy, the retry policy, and the concurrency policy to you. Two very different designs
can both be correct; the tests grade properties, not a blueprint. Before you write code,
fill in `DECISION.md`.

You implement two entry points (in `src/service.ts` and `src/pipeline.ts`); the shared
`contract.ts` (zod schemas) is given and must not be weakened.

```ts
// The service under test — you design its data model + idempotency.
const { app, store } = createService({ processingDelayMs: 0 })

// The orchestration — you design the queue + client + retry/idempotency wiring.
const { results } = await runWorkload({
  baseUrl,                 // where `app` is listening
  requests: [{ url }, …],  // logical creates
  concurrency: 4,          // ceiling on outbound requests in flight
  retries: 3,
  fetchImpl,               // injectable wire (defaults to global fetch)
})
```

## Requirements (as invariants)

These are contracts — what a test can observe — not signatures.

1. **The service is idempotent.** Creating the *same logical resource* many times —
   concurrently, and after a lost-response retry — leaves the service holding **exactly
   one** record. `store.count()` reflects distinct records; the collision-freedom test
   reads it. *How* you make a repeated create collapse to one record is your call
   (natural key on the URL? a client-supplied idempotency token? something else) — but a
   design that mints a fresh record per `POST` fails this outright.
2. **Concurrency is bounded on the wire.** At no instant are more than `concurrency`
   outbound requests in flight — **including retries**. The test measures this by
   instrumenting `fetchImpl` (a shared in-flight counter), not by trusting any
   self-reported `active`. Whether the queue's slot count *is* that bound or you enforce
   it elsewhere is your decision.
3. **Transient failures are retried.** A request that fails is retried up to `retries`
   times with `backoffMs(attempt)` between tries, and eventually succeeds if the failure
   clears within budget. No request is silently dropped.
4. **`runWorkload` never rejects.** It resolves with one `CreateOutcome` per request, in
   input order. A request that exhausts its retries becomes an `ok: false` outcome — a
   typed error, never a thrown exception that sinks the batch.
5. **Responses are validated.** Every response body is checked against the contract. A
   2xx body that violates it is surfaced as `ok: false` with
   `status: CONTRACT_VIOLATION_STATUS` — never a crash and never `undefined` leaking into
   downstream logic. A request that never reached a server is `status: NETWORK_ERROR_STATUS`.
6. **Success and error bodies are on-contract.** The service serializes success through
   `LinkSchema` and every error through `ApiErrorSchema`.

## Constraints

- Only the provided deps: `express` 5, `zod` v3. No other libraries. Do **not** import
  from the other exercises' `solution/` folders — this is standalone; build your own
  queue and client.
- Strict TypeScript (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`): no `any`,
  no `@ts-ignore`. Stub and solution must typecheck.
- The idempotency check-and-commit must not straddle an `await` — a create that yields
  between "does it exist?" and "insert" can race two concurrent duplicates into two
  records.
- No busy-waiting; scheduling is event-driven (promise/timer callbacks).

## Decision (record before you implement)

`DECISION.md` hands you two real forks. Fill in the bottom **before** coding:

1. **Idempotency key** — how does a *retried* create avoid double-inserting? A natural
   key (the URL is its own identity) needs no client cooperation but only dedupes
   creates that are semantically identical; an explicit idempotency token dedupes *any*
   repeated operation but the client must generate it once per logical op and **reuse it
   across retries** (a fresh token per attempt defeats the whole thing).
2. **Does the queue's concurrency bound the outbound requests?** If a slot is held for a
   job's whole lifecycle (attempts + backoff waits), the queue's `concurrency` *is* the
   wire ceiling. If a backing-off job releases its slot, throughput rises but you now
   bound outbound concurrency somewhere else — say where.

The tests accept either branch of each fork; make your implementation match what you
wrote down.

## Example

```ts
const { app, store } = createService()
const server = app.listen(0)
// … resolve baseUrl from server.address() …

const { results } = await runWorkload({
  baseUrl,
  requests: [{ url: 'https://a.example' }, { url: 'https://a.example' }], // same URL twice
  concurrency: 2,
  retries: 3,
})

results.every((r) => r.ok)   // true
store.count()                // 1  — the duplicate collapsed
```

## What a senior answer looks like

- Idempotency is a property of the *store's shape* (a keyed lookup that a repeat hits),
  not a guard a reviewer has to spot — and the commit never straddles an `await`.
- The concurrency ceiling holds while jobs are mid-retry, because the slot accounting
  covers backoff, not just the active request.
- The client validates *responses*, so contract drift is caught at the boundary as a
  typed outcome instead of an `undefined` three call-frames deep.
- `runWorkload` is total: one poisoned request degrades to one failed outcome, never a
  rejected batch.
- `DECISION.md` names two viable options per fork, the constraint that picked one, and
  what would flip it — and the code matches the record.

## Run

- `pnpm vitest run packages/07-capstones/exercises/senior/03-resilient-pipeline` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/07-capstones/exercises/senior/03-resilient-pipeline` verifies the reference.
