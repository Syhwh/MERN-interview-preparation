# Solution notes — Typed Config

## Approach

One coercer per field, each owning its default and its validation, and a `parseConfig`
that just assembles their results:

- **`parsePort`** — `undefined` → `3000`; otherwise `Number(value)` and reject unless it
  is an integer in `1`–`65535`. `Number('80.5')` is `80.5` (not an integer → reject);
  `Number('abc')` is `NaN` (→ reject); `Number('')` is `0` (→ reject).
- **`parseDebug`** — `undefined` → `false`; exactly `"true"`/`"false"` map to the
  booleans; anything else throws.
- **`name`** — `raw.NAME ?? 'app'`.

## Key decisions & tradeoffs

- **"Missing" and "invalid" are different** — a missing field gets its default; a field
  that is *present but wrong* throws. Collapsing the two (defaulting on any failure)
  would hide a misconfigured `PORT=8O80` behind a silent `3000`, and the app would boot
  on the wrong port with no signal. Failing loud at the boundary is the point.
- **Per-field coercers over inline branches** — each helper is independently testable and
  keeps `parseConfig` a flat, readable assembly. It also localizes the default and the
  rule for each field in one place, so changing the `PORT` range touches exactly one
  function.
- **`Number.isInteger` + bounds over `Number(x)` truthiness** — a lax check would accept
  `'80.5'` (a float port) or `'70000'` (out of the 16-bit range). Validating the actual
  constraint, not just "parses to something", is what makes the returned `number` safe to
  use as a port.
- **`?? 'app'` for name** — defaults only on nullish, so an explicit empty `NAME=''`
  would pass through as `''`. If empty names are illegal, that becomes another throw —
  worth flagging as a domain decision rather than assuming.

## Complexity

- O(1): a fixed set of fields, constant work each.

## What interviewers probe next

- *"Why throw instead of returning defaults on bad input?"* — Silent defaulting masks
  misconfiguration; the process starts in a subtly wrong state that's hard to trace.
  Throwing at parse time fails fast, next to the offending value.
- *"How would you scale this to twenty fields?"* — A schema-driven approach (a validator
  like zod, or a small table of `{ key, coerce, default }`) removes the per-field
  boilerplate and centralizes error reporting; the per-field-coercer shape here is the
  hand-rolled version of that.
- *"Is `Number` the right parser for `PORT`?"* — `Number` rejects trailing junk (`'80x'`
  → `NaN`) which `parseInt` would accept (`parseInt('80x')` → `80`). For a strict port,
  `Number` + `Number.isInteger` is the safer pair.
