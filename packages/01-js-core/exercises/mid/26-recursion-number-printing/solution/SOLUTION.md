# Solution notes — Generating Sequences Without Loops

## Approach

Every generator here replaces a loop with a recursive "do one, recurse on the rest".

- **`range`** has one base case, `from === to → [from]`, and one recursive case. The step
  direction is derived from the sign of `to - from` (`from < to ? 1 : -1`), so a single
  function handles ascending and descending with no duplicated branch. Each frame prepends
  its own value: `[from, ...range(from + step, to)]`.

- **`numberToWords`** is layered recursion, smallest unit outward:
  1. `underHundred(1–99)` — teens (`< 20`) index straight into the `ONES` table; otherwise
     `TENS[⌊n/10⌋]` plus a **hyphenated** ones word when the ones digit is non-zero.
  2. `underThousand(1–999)` — the hundreds word plus a recursive `underHundred` remainder.
  3. `groups(n, scaleIndex)` — the group combiner: peel off `n % 1000`, **recurse on
     `⌊n / 1000⌋`** with the next scale index, and tag each non-empty group with its scale
     word (`thousand`, `million`, `billion`, …). Empty groups contribute nothing, so
     `1000000` becomes `"one million"`, never `"one thousand thousand"`.

  `numberToWords` itself is just three guard clauses over `groups`: reject non-integers,
  special-case `0 → "zero"` (the sole place a zero group yields a word), and handle negatives
  by recursing on `-n` behind a `"negative "` prefix. No `"and"` is ever inserted.

- **`pyramid`** is recursion nested in recursion. The pyramid of `n` is *the pyramid of
  `n-1` plus one more row* (`[...pyramid(n - 1), pyramidRow(n)]`), with `n <= 0 → []`. Each
  row is itself recursive: `pyramidRow(k) = pyramidRow(k - 1) + k`, base `k === 1 → "1"`.

## Key decisions & tradeoffs

- **No loops, by construction.** Every repetition is a recursive call; the only "iteration"
  primitives used are array spreads and a `.filter(Boolean)` to drop empty group strings —
  no `for`/`while` anywhere. This is the whole point of the exercise, so honoring it in the
  reference matters even though a test can't see it.
- **Table lookups over arithmetic spelling.** `ONES`/`TENS`/`SCALES` arrays keep the word
  logic declarative and make the teens/tens/hyphenation rules obvious. `SCALES` is easily
  extended (quadrillion and beyond) without touching the recursion.
- **Group recursion over a flat switch.** Recursing per thousand-group means the same three
  functions cover 42 and 42 billion; a flat approach would balloon with every new scale.
- **Direction from the sign in `range`.** Computing `step` once avoids two near-identical
  recursive branches and makes `range(n, n)` the natural single base case.
- **Validation.** All three reject non-integers up front with a `RangeError`.
  `numberToWords` would otherwise recurse into `Math.floor` nonsense on `2.5`/`NaN`; more
  importantly, `range` and `pyramid` on a fractional bound *never reach their base case*
  (`from === to`, `n <= 0`) and recurse until the stack overflows. The guard converts a
  cryptic, slow `Maximum call stack size exceeded` into a fast, meaningful error.

## Complexity

- `range(from, to)`: **O(k)** calls and O(k) output for `k = |to - from| + 1`; recursion
  depth is O(k).
- `numberToWords(n)`: **O(g)** where `g` is the number of thousand-groups (≈ `log₁₀ n / 3`) —
  effectively constant for real-world numbers; each group does O(1) table work.
- `pyramid(n)`: builds `n` rows whose lengths grow, so **O(n²)** characters total; recursion
  depth O(n) for the outer build and O(n) for the deepest row.

## What interviewers probe next

- *"Where would this overflow the stack?"* — `range` recurses once per element, so a huge
  span (e.g. `range(0, 1e6)`) blows the stack. A loop, an explicit stack, or chunking fixes
  it; the recursive form is for clarity, not for unbounded spans.
- *"Add `and` for British style — `one hundred and one`?"* — Insert `"and"` in
  `underThousand` when there's a hundreds part **and** a non-zero remainder. Keeping the
  hundreds/remainder split explicit is what makes that a one-line change.
- *"Handle decimals or negatives-with-fraction?"* — Split on the decimal point, spell the
  integer part with the existing engine, then spell fractional digits individually
  (`"point three four"`); the group recursion stays untouched.
- *"Why derive `step` instead of two functions?"* — One function means one base case and one
  place for off-by-one bugs to hide; the sign derivation is the smallest change that unifies
  both directions.
