# Solution notes — Environment Config Loader

## Approach

One pure function, one `issues: string[]` accumulator. Each variable is handled in its
own block: apply the default, coerce, validate, and on failure `push` a specific message
rather than throwing. After all variables are processed, if `issues` is non-empty, throw
a single `ConfigError(issues)`. On success, assemble the typed `AppConfig`.

Because the function receives the environment as a parameter and touches no
`process.env`, it's a plain unit under test — no mocking, no globals.

## Key decisions & tradeoffs

- **Collect-then-throw, not fail-fast.** Failing on the first bad variable forces an
  operator into a fix-one-rerun-repeat loop. Accumulating every problem and throwing once
  means a misconfigured deploy is diagnosed in a single run. This is the central design
  point — `issues` is the payload, the `message` is just a rendering of it.
- **A structured `Error` subclass.** `ConfigError` carries `issues: readonly string[]`
  so callers can log/format them, and composes a readable `message` for the common case
  of an uncaught throw at boot. Throwing a string or a generic `Error('bad config')`
  would lose the structure.
- **Range-check `PORT`, don't just `Number()`.** `Number('3.5')` is `3.5`,
  `Number('70000')` is `70000`, `Number('')` is `0` — all nonsense as ports. The check is
  `Number.isInteger(n) && 1 <= n <= 65535`, and empty string is treated as "absent" so
  the default applies.
- **`FEATURE_FLAG` accepts exactly `'true'`/`'false'`.** Guessing (`'1'`, `'yes'`, `'on'`
  → true) invites ambiguity — is `'0'` false or a typo? Two exact strings, everything
  else is an error. Empty string means "not set", so the `false` default applies.
- **Validated unions, honest types.** `NODE_ENV`/`LOG_LEVEL` are validated against
  literal arrays via a reusable `oneOf` type guard. The final narrowing casts are sound
  because the `issues.length > 0` guard guarantees every raw value already passed its
  check — the cast documents an invariant the control flow enforces.

## Complexity

O(1) — a fixed number of variables, each validated once. No I/O.

## What interviewers probe next

- *"Why not just use zod / envalid?"* — For a real service, do — a schema library gives
  you this plus parsing, coercion, and `.safeParse`. This exercise is the hand-rolled
  version to show you understand what such a library is doing: defaults, coercion,
  aggregation, and typed output.
- *"Where should this run?"* — Once, at startup, before the server binds a port —
  fail-fast so a misconfigured process never accepts traffic. The result is passed
  (injected) into the app factory, not read ad hoc later.
- *"How do you handle secrets?"* — Same loader, but never log the values (only the
  variable names), and source them from a secret manager rather than plain env in prod.
- *"Adding a new required var later?"* — One new block; existing callers that don't set
  it now get a clear `ConfigError` at boot instead of an `undefined` surfacing deep in a
  request. That early, aggregated failure is the whole value of the pattern.
