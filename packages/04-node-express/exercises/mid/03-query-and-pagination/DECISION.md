# Decision record — mid/03 Query & Pagination

## The choice
When a query parameter arrives invalid or out of range — `?limit=abc`, `?limit=999`,
`?page=0`, `?page=-3`, an unknown `?sort` field, or a bad sort direction — the endpoint
must commit to one of two policies, applied **uniformly** across every parameter:

- **Coerce / clamp** — replace the bad value with a safe default (or clamp it into the
  legal range), serve `200`, and echo back the *effective* `page`/`limit` so the client
  can see what was actually used.
- **Reject with 400** — refuse to guess: return `400` with a machine-readable `issues`
  list naming what was wrong.

## What each optimizes for
**Coerce / clamp** optimizes for *availability and forgiveness*. A hand-typed URL, a
stale bookmark, or a client that appends an empty `?limit=` still renders a usable page.
The cost: a genuine client bug (a typo'd `limit`, an off-by-one `page`) is silently
corrected instead of surfaced, so it can ship unnoticed — the echoed `page`/`limit` are
the only signal that a correction happened.

**Reject with 400** optimizes for *contract sharpness*. Every malformed request gets one
uniform, debuggable failure path, and a client that sends garbage learns immediately.
The cost: the endpoint is brittle to casual/manual use, and you now own an error
envelope (`issues`) that clients must program against — the same shape the senior REST
exercise commits to.

## Your choice and why
<The decision, and the constraint that drove it.>

## What would change your mind
<What fact about scale, traffic shape, team, or failure tolerance flips this?>

## What breaks first
<Under what conditions does your choice fail, and how would you notice?>
