# Solution notes — Template-Literal Routes

## Approach

**Type level.** Three small aliases compose the parser:

1. `PathParams<Path>` splits on the **first** slash with
   `` Path extends `${infer Head}/${infer Rest}` `` and recurses on `Rest`. Template
   literal `infer` is non-greedy, so `Head` is always exactly one segment — no manual
   index bookkeeping.
2. `SegmentParams<S>` classifies one segment. Order is the whole trick:
   `` `:${infer Name}?` `` must be tested *before* `` `:${infer Name}` ``, otherwise the
   plain-param branch captures `'tab?'` as the name. Optional params map to
   `{ [K in Name]?: string }` — a real `?` modifier, which is what
   `exactOptionalPropertyTypes` keys off.
3. Segments fold into an intersection (`{}` is the identity, so static segments cost
   nothing), and `Simplify` — a homomorphic `{ [K in keyof T]: T[K] }` — flattens it
   into one readable object while preserving the `?` modifiers.

**Runtime.** `buildPath` is a straight map over `pattern.split('/')`: substitute and
`encodeURIComponent` param segments, `continue` past absent optional ones (dropping
the slash too, since joining happens at the end), throw a named error for absent
required ones. `matchPath` is a two-pointer walk with **bounded backtracking**: an
optional param first tries to consume a segment (greedy left-to-right), then falls
back to skipping. Static segments and required params are deterministic, so the
backtrack depth is capped by the number of optional params.

## Key decisions & tradeoffs

- **`{}` for the no-params case** — `Record<never, never>` and `{}` are mutually
  assignable, so the choice is about stated intent, not behavior. `{}` reads as "no
  constraints on the params argument", which is precisely the contract. The README
  says this out loud because "`{}` means any non-nullish value" trips people up.
- **`tab?: string`, not `tab?: string | undefined`** — under
  `exactOptionalPropertyTypes` these are different APIs. Requiring callers to *omit*
  the key keeps `buildPath({ id, tab: maybeUndefined })` from compiling and then
  surprising someone when the segment vanishes.
- **Greedy consume-then-skip for optional params** — skip-first would bind
  `'/a/:x?/:y?'` vs `'/a/b'` to `y`, which no reader expects. Greedy matches the
  intuition "params fill left to right"; backtracking keeps middle optionals
  (`'/a/:x?/b'`) correct without special cases.
- **`safeDecode` instead of bare `decodeURIComponent`** — `decodeURIComponent('%ZZ')`
  throws `URIError`. A router's matcher sits on the hostile-input boundary; a
  non-matching URL must be a `null`, never an exception.
- **Two commented casts** (`params as Record<...>`, result `as ExtractParams<P> | null`)
  — while `P` is generic, `ExtractParams<P>` is an unresolved conditional the compiler
  can neither index nor build. The casts sit exactly at the type/runtime seam and
  nowhere else.

## Complexity

- `ExtractParams`: linear in segment count; instantiation depth is one level per
  segment (far under the compiler's recursion budget for realistic routes).
- `buildPath`: O(s) for s segments.
- `matchPath`: O(s) when no optionals; worst case O(s · 2^k) for k optional params —
  k is tiny in practice, and each branch is O(s). The accumulator is copied per
  binding (`{ ...acc }`) to keep backtracking undo-free; a mutate-and-rollback
  version would save allocations at the cost of subtle bugs.

## What interviewers probe next

- *"Why does `` `${infer Head}/${infer Rest}` `` split on the first slash and not the
  last?"* — Template-literal inference for a leading `infer` before a literal
  delimiter is non-greedy by specification; that guarantee is what makes the
  recursion well-founded.
- *"What happens with `:id` embedded mid-segment, like `'/file-:name'`?"* — Not a
  param under this grammar (segments must *start* with `:`); the type and runtime
  agree it's static. Extending both to mid-segment params is the natural follow-up.
- *"Where does this break at scale?"* — Very long paths hit the type-instantiation
  ceiling, and unions of patterns (`'/a' | '/b'`) distribute — `ExtractParams` of a
  union is a union of param objects, which is usually what a route-table type wants.
- *"Why return `null` instead of throwing on mismatch?"* — Mismatch is an expected
  outcome (routers try patterns in order), not an exceptional one; `null` keeps the
  hot path allocation-light and forces callers through a narrowing check.
