# 06 — String Basics

**Difficulty**: junior · **Time box**: 25 min · **Topics**: string methods, split/join, case conversion, slice, template literals

## Statement

Strings are immutable in JavaScript — every "change" actually produces a new string — and
the built-in methods (`split`, `slice`, `toUpperCase`, `replace`, `trim`) are the vocabulary
for reshaping them. This exercise builds four of the small string transforms that show up
constantly in real UIs: initials for an avatar, a slug for a URL, a truncation for a preview,
and title case for a heading.

Implement four helpers using string methods only — no regex is required except the tiny
whitespace pattern noted in the hints.

## Signatures

```js
initials(name)     // → first letter of each word, uppercased: 'Ada Lovelace' → 'AL'
slug(s)            // → lowercase, spaces→dashes: 'Hello World' → 'hello-world'
truncate(s, n)     // → first n chars + '…' if longer than n, else s unchanged
titleCase(s)       // → each word's first letter up, the rest down: 'hELLO' → 'Hello'
```

## Constraints

- `initials` uppercases each initial and ignores extra/edge whitespace; an empty or
  all-whitespace name returns `''`.
- `slug` trims edge whitespace first (no leading/trailing dash), lowercases, and collapses
  each run of whitespace into a single dash. **Punctuation is left as-is** — do not strip it.
- `truncate` appends a **single** `…` character (U+2026, not three dots) only when
  `s.length > n`. When `s.length <= n` (including exactly equal) it returns `s` unchanged.
- `titleCase` lowercases the tail of each word, not just uppercasing the first letter, so
  `hELLO` becomes `Hello`. Words are separated by single spaces.
- No external libraries. Plain modern JS (ESM).

## Example

```js
initials('Ada Lovelace')        // → 'AL'
initials('Cher')                // → 'C'
initials('')                    // → ''

slug('Hello World')             // → 'hello-world'
slug('  Foo Bar  ')             // → 'foo-bar'

truncate('hello world', 5)      // → 'hello…'   (11 > 5 → cut + ellipsis)
truncate('hi', 5)               // → 'hi'        (2 <= 5 → unchanged)
truncate('hello', 5)            // → 'hello'     (5 == 5 → unchanged)

titleCase('hello world')        // → 'Hello World'
titleCase('hELLO wORLD')        // → 'Hello World'
```

## What NOT to do

- Don't mutate by index (`s[0] = 'A'` does nothing — strings are immutable). Build a new
  string instead.
- Don't append `'...'` (three periods) in `truncate` — the contract is one `…` character.
- Don't only uppercase the first letter in `titleCase` and leave the rest as-is; the tail
  must be lowercased so `hELLO` → `Hello`.
- Don't reach for a slug library — `trim`, `toLowerCase`, and `replace` are enough.

## Hints

<details>
<summary>Hint 1 — words in, string out</summary>

`str.split(/\s+/)` breaks a string into an array of words on runs of whitespace;
`arr.join('')` (or `join(' ')`) puts them back. `str.trim()` first removes leading/trailing
whitespace so you do not get empty edge words.
</details>

<details>
<summary>Hint 2 — one letter at a time</summary>

`word[0]` (or `word.charAt(0)`) is the first character; `word.slice(1)` is everything after
it. `.toUpperCase()` / `.toLowerCase()` return new, case-shifted strings.
</details>

<details>
<summary>Hint 3 — cut and mark</summary>

`s.slice(0, n)` is the first `n` characters. Compare `s.length` to `n` to decide whether to
append the `…`. A template literal (`` `${head}…` ``) or plain `+` both work to attach it.
</details>

## Feeds

**Feeds**: mid/03-string-toolkit

## Run

- `pnpm vitest run packages/01-js-core/exercises/junior/06-string-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/junior/06-string-basics` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
