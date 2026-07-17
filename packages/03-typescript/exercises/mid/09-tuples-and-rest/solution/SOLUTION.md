# Solution notes — Tuples and Rest

## Approach

- **`zip`** — take `Math.min(a.length, b.length)` as the bound and push `[a[i], b[i]]`
  pairs. Truncating to the shorter array means every pair is complete.
- **`sum`** — `nums.reduce((t, n) => t + n, 0)` over the rest parameter.
- **`head` / `tail`** — `arr[0]` (already `T | undefined`) and `arr.slice(1)` (a fresh
  array; `slice` never mutates).
- **`Head<T>`** — `T extends readonly [infer H, ...unknown[]] ? H : never`. One `infer`
  grabs the first element; the empty tuple falls to `never`.
- **`Tail<T>`** — `T extends readonly [unknown, ...infer Rest] ? Rest : []`. The leading
  `unknown` skips the head; `infer Rest` captures everything after it.

## Key decisions & tradeoffs

- **`Math.min` bound over zipping to the longer length** — the alternative (pad the short
  side with `undefined`) forces every consumer to handle holes and contradicts the
  `[A, B]` element type. Truncating keeps the return type honest.
- **One commented cast in `zip`** — indexing under `noUncheckedIndexedAccess` yields
  `A | undefined`, but the loop bound (`i < min length`) guarantees the read is
  in-bounds. Rather than launder that with `!` everywhere, a single `as A`/`as B` at the
  push site, with a comment stating the invariant, is the idiomatic floor.
- **`slice` for `tail`** — returns a new array, preserving the input. Returning
  `arr.splice(1)` or reassigning would mutate the caller's data — a classic surprise.
- **Single-level `infer` for `Head`/`Tail`** — the exercise deliberately stops short of
  recursive tuple types (reversing, length counting, etc.); one conditional with a rest
  pattern is the readable, mid-level tool and covers the head/tail case exactly.

## Complexity

- `zip` and `sum` are O(n); `head` is O(1); `tail` is O(n) for the copy.

## What interviewers probe next

- *"Why truncate `zip` instead of padding?"* — Padding reintroduces `undefined` into the
  pair type, so every caller must re-check. Truncation matches the `[A, B]` contract:
  each pair is two real values.
- *"Read `Tail`'s pattern for me."* — `T extends readonly [unknown, ...infer Rest]`: match
  a tuple whose first element is anything and bind the remaining elements as `Rest`;
  return `Rest`, or `[]` when there's nothing to match.
- *"Could `head` return a precise type for a tuple?"* — Yes: typed as `Head<T>` for a
  tuple argument it could return the exact first element type instead of `T | undefined`.
  Here `head` is array-shaped on purpose; the precise version is what `Head<T>`
  demonstrates at the type level.
