# Solution notes — String Basics

## Approach

Each helper is a small pipeline of built-in string/array methods:

- `initials` → `trim().split(/\s+/).filter(...).map(w => w[0].toUpperCase()).join('')`:
  split into words, take and uppercase each first letter, join.
- `slug` → `trim().toLowerCase().replace(/\s+/g, '-')`: normalize edges and case, then
  collapse whitespace runs into single dashes.
- `truncate` → return `s` when `s.length <= n`, else `s.slice(0, n) + '…'`.
- `titleCase` → `split(' ').map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ')`.

## Key decisions

- **Strings are immutable — always build a new one.** None of these methods mutate `s`;
  each returns a fresh string. There is no in-place edit to reach for even if you wanted one.
- **Split on `/\s+/` and `filter` empties.** Splitting on a run of whitespace (not a single
  space) plus a `trim` means `'  ada   lovelace  '` still yields exactly `['ada','lovelace']`,
  so doubled and edge spaces do not create empty "words".
- **`truncate` uses `<= n`, not `< n`.** A string whose length equals `n` is *not* longer
  than `n`, so it is returned untouched — only genuinely longer strings get the ellipsis.
- **`titleCase` lowercases the tail.** Uppercasing only the first character would leave
  `hELLO` as `HELLO`; lowercasing `word.slice(1)` is what normalizes the whole word.
- **Slug leaves punctuation alone.** A production slugger also strips/transliterates
  punctuation and accents; that is deliberately out of scope here to keep the rule one line.

## Complexity

All four are O(n) in the length of the input string — each character is visited a constant
number of times.

## What interviewers probe next

- *"Why can't you do `s[0] = 'A'`?"* — Strings are immutable primitives; index assignment
  silently does nothing. You must construct a new string.
- *"`slice` vs `substring` vs `substr`?"* — `slice` is the modern choice (handles negative
  indices predictably); `substr` is deprecated.
- *"How would you make the slug production-grade?"* — Strip non-alphanumerics, collapse
  repeated dashes, transliterate accents (`normalize('NFKD')` then remove combining marks).
