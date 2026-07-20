# 03 — String Toolkit

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: strings, regex, unicode, template rendering

## Statement

Slugs for URLs, truncated previews for cards, title-cased headings, word counts for an
editor, and a tiny placeholder templater — every product grows this exact set of string
helpers. This exercise is that toolkit, with the fiddly parts (unicode letters, dash
collapsing, ellipsis budgeting) made explicit.

Implement five pure functions. None may mutate their inputs (strings are immutable anyway).

## Requirements

1. `slugify(s)` — lowercase the string, turn runs of whitespace into a single `-`, strip
   any character that is not a unicode letter, unicode digit, or `-`, collapse
   consecutive dashes into one, and trim leading/trailing dashes.
2. `truncate(s, max, ellipsis = '…')` — if `s.length <= max`, return `s` unchanged.
   Otherwise return `s.slice(0, max - ellipsis.length) + ellipsis`, so the result length
   (ellipsis included) is exactly `max`.
3. `capitalizeWords(s)` — split on whitespace, drop empty tokens, upper-case the first
   letter of each word and lower-case the rest, and join with single spaces.
4. `countWords(s)` — the number of whitespace-separated tokens. An empty or
   whitespace-only string is `0`.
5. `template(str, vars)` — replace every `{{key}}` placeholder with `vars[key]`. If `key`
   is not present in `vars`, replace it with the empty string `''`.

## Edge cases you must handle

- Multiple, leading, and trailing spaces (slugify, capitalizeWords, countWords).
- The empty string (every function).
- `template` placeholders whose key is missing from `vars` → replaced with `''`.
- Unicode letters are preserved by `slugify` (e.g. `'Café Münchën'` keeps the accents).

### Defined behavior for tricky inputs (pinned)

- **`slugify`** keeps unicode digits (`'Product 123'` → `'product-123'`), drops underscores
  and every symbol/emoji (`'foo_bar'` → `'foobar'`, `'hi 😀 there'` → `'hi-there'`), and
  returns the **empty string** when nothing survives (`'!!!'`, `'---'`, and whitespace-only
  all → `''`).
- **`truncate`** budgets the ellipsis into `max`: a truncated result is exactly `max` code
  units long, and **never longer than `max` under any input**. When
  `ellipsis.length === max` the result is just the ellipsis; when the ellipsis is *longer*
  than `max` the ellipsis itself is cut (`truncate('hello', 2, '...')` → `'..'`,
  `truncate('hello', 0)` → `''`). Note that `max - ellipsis.length` goes negative here and
  `slice(0, -n)` counts from the **end**, so an unguarded implementation returns *more* of
  the string the smaller `max` gets. `max` must be a non-negative integer — anything else
  (negative, fractional) throws a `RangeError`. `s.length` measures UTF-16 code units (the
  exact-`max` boundary returns `s` untouched).
- **`capitalizeWords`** upper-cases the first character and lower-cases the remainder of
  each token, unicode-aware (`'münchën'` → `'Münchën'`), and treats tabs/newlines as word
  separators, collapsing all runs of whitespace to single spaces.
- **`countWords`** counts whitespace-separated tokens; punctuation stays attached to its
  token (`'hello, world!'` → `2`). Empty/whitespace-only → `0`.
- **`template`** matches `{{key}}` where `key` is `\w+` only. A placeholder with dots or
  surrounding spaces (`{{a.b}}`, `{{ name }}`) does **not** match and is left literal.
  Presence is decided by **own-ness** (`Object.hasOwn`), *not* the `in` operator: a key
  whose value is `0` / `false` / `''` renders that value stringified, and a key explicitly
  set to `undefined` renders `'undefined'`, but an **inherited** member is treated as
  absent — `{{constructor}}` and `{{toString}}` render `''` rather than dumping
  `"function Object() { [native code] }"` into the output. A key **absent** from `vars`
  becomes `''`. An own `__proto__` key is an ordinary variable. A null-prototype `vars`
  object works. Substitution is **single-pass**: text inserted by one placeholder is never
  re-scanned, so user data cannot inject further placeholders. Replacement text is inserted
  literally — `$&`, `$1`, `$$` are not expanded.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Unicode handling uses `\p{L}` / `\p{N}` with the `u` regex flag.

## Example

```js
slugify('  Hello, World!  ')        // 'hello-world'
slugify('Café Münchën')             // 'café-münchën'
truncate('hello world', 8)          // 'hello w…'
truncate('hi', 8)                   // 'hi'
capitalizeWords('the QUICK  fox')   // 'The Quick Fox'
countWords('  one   two three ')    // 3
template('Hi {{name}}!', { name: 'Ada' })  // 'Hi Ada!'
template('Hi {{name}}!', {})        // 'Hi !'
```

## What a strong answer looks like

- `slugify` uses a unicode-aware regex (`\p{L}\p{N}` with the `u` flag) instead of the
  ASCII-only `[a-z0-9]`, so accented text survives.
- `truncate` budgets the ellipsis into `max` rather than appending past the limit, and
  short-circuits when no truncation is needed.
- `template` uses a single `replace` with a callback keyed on capture groups, not a loop
  over `Object.keys` doing repeated global replaces.
- Whitespace handling is centralized (split on `/\s+/`, filter empties) rather than
  scattered special cases.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/03-string-toolkit` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/03-string-toolkit` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
