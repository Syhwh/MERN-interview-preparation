# Spoiler strip — packages/07-capstones

Job 1: remove solution-revealing content from exercise READMEs. Only README.md files
under `exercises/` were touched. src/, test/, solution/, SOLUTION.md untouched.

## mid/01-url-shortener/README.md

Deleted:
- "What a strong answer looks like" (14 lines) — named the boundary design, both
  code-generation recipes with their justifications, the zod-at-the-edge pattern,
  and the exact redirect/click semantics the tests check.
- Statement recipe naming: "base62-encoded counter (collisions impossible by
  construction) or random-with-retry against the set of taken codes" → replaced with
  the bare constraint (pick a strategy, make it collision-free, document it). The
  constraint itself also remains in Constraints.
- Edge bullet "Stats on a never-clicked code report clicks: 0; an unknown-code
  redirect never bumps a counter" — pure test reveal; the contract stays guessable
  (Requirements pin `clicks: 0` at creation, stats-not-a-click, and unknown → 404).

Kept: full edge list of 400/404 contract pins (verified against test/ — all are
asserted status/shape contracts, no technique naming).

## mid/02-mini-typed-client/README.md

Deleted:
- "What a strong answer looks like" (13 lines) — single-`request()`-core architecture,
  one-error-helper pattern, issue-mapping approach.

Kept: entire edge list. Every bullet is a contract pin (400 + issues path, typed 404,
round-trip, drift → `-1` sentinel) already promised by Requirements 11–14; deleting
them would make the sentinel semantics unguessable.

## senior/01-job-queue/README.md (EXCEPTION — minimal strip)

Deleted ONLY "What a senior answer looks like" (16 lines) — it supplied the entire
design: ordered ready-list with binary insert + sequence number, single `pump()`
scheduler, retry-loop-lives-with-the-job (backoff holds a slot — the decision a later
job hands back to the learner), `Promise.race` timeout shape, derived idle predicate,
snapshot-iterating emit. Everything else left intact per instruction, including the
edge list: backoff exactness ("not one millisecond early"), pause-during-backoff,
idle-once-per-drain etc. are exact semantics pinned by the fake-timer tests and stay
as contract statements for the capstone-rebuild job.

## senior/02-typed-api-client/README.md

Deleted:
- "What a senior answer looks like" (16 lines) — request-core architecture,
  `encodeURIComponent`/`URLSearchParams` technique naming, z.infer/z.input derivation
  recipe.
- Trap explanation on the path-encoding edge bullet: "— proves path encoding (an
  unencoded client would hit the legacy route and report a contract violation
  instead)". The observable pin `getUser(id + '/legacy') → 404, not -1` stays;
  Requirement 17 keeps URL-encoding an explicit, guessable requirement.

Kept: sentinel constants (`0` / `-1`, exported names), `ApiError` envelope, strict
at-least-one-key PATCH schema bullets — all contract pins verified against test/.

## Ambiguous keeps

- senior/02 edge bullet `getUser(id + '/legacy') → 404, not -1`: kept as a contract
  pin (exact expected Result), though it also points at the test. Arbiter call:
  removing it would leave the encoding requirement stated but the -1-vs-404
  distinction undocumented.
- mid/02 drift bullet ("a server that returns a Note missing a field → status: -1"):
  kept — it is the only place the drift-test *observable* is spelled out, and the
  `-1` sentinel is an exported constant (contract).

## Totals

- Files touched: 4 READMEs + this report.
- Lines deleted: ~66 (14 + 3 net statement trim + 3 bullet in mid/01; 15 in mid/02;
  18 in senior/01; 18 + 1 partial bullet in senior/02).
