# Job 3a — Decision hand-backs

Each listed exercise received a `DECISION.md` (learner fills the lower half before
implementing) and a README "## Decision (record before you implement)" section replacing
the pre-made choice. Tests were loosened only where they over-pinned a choice between two
correct designs; where a test encodes a real correctness difference, it stays as the
outcome-grader and `DECISION.md` carries the reasoning.

## 04-node-express

- **mid/03-query-and-pagination** — coerce-vs-400. Four edge tests hard-pinned the coerce
  branch; loosened via `expectClampedOr400` to accept either a 200-clamped or 400-issues
  response. Reference (coerce) green (16/16).
- **senior/03-rest-crud** — cursor-vs-offset + deleted-cursor policy. Suite is
  cursor-specific (nextCursor, stale-cursor→400); NOT loosened (would need a suite
  rewrite). DECISION.md carries model choice + the bare-id-vs-composite-cursor
  deleted-anchor reasoning; tests grade the cursor outcome.
- **senior/04-rate-limiter** — sliding-vs-counter. Sliding-proof test encodes the real
  boundary-burst correctness difference; NOT loosened. DECISION.md asks the learner to
  choose and, if counter, document the accuracy traded away.
