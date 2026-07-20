# Solution notes — String Toolkit

## Approach

- `slugify` is a pipeline of `replace` passes: lowercase and trim, whitespace runs → `-`,
  strip anything that is not a unicode letter/digit/dash, collapse dash runs, and finally
  trim edge dashes. The unicode class `[^\p{L}\p{N}-]` with the `u` flag is what keeps
  accented text intact.
- `truncate` rejects invalid bounds, short-circuits when the string already fits, and
  budgets the ellipsis into `max`. If the ellipsis itself does not fit, it is sliced to
  the available length rather than allowing the result to exceed `max`.
- `capitalizeWords` and `countWords` share the same tokenizer: `split(/\s+/)` then
  `filter(Boolean)` to drop the empty strings that leading/trailing whitespace produces.
- `template` uses one global `replace` with a callback. The capture group is the key;
  an own-property check decides between the stringified supplied value and `''`.

## Key decisions & tradeoffs

- **Unicode-aware slug regex.** `[a-z0-9]` would mangle `café` → `caf`. `\p{L}\p{N}` with
  the `u` flag is the correct, if slightly less obvious, choice — worth calling out.
- **Ellipsis counts toward `max`.** Truncating "to 8 chars" should yield 8 characters,
  ellipsis included, not 8 + 1. The `max - ellipsis.length` slice is the crux; a naive
  `slice(0, max) + '…'` overshoots. Slicing an oversized ellipsis handles small bounds.
- **Own keys, not the prototype chain.** An own-property check keeps names such as
  `constructor` and `toString` from resolving through `Object.prototype`, while a key
  explicitly set to `undefined` still counts as present and stringifies.
- **Whitespace is normalized, not preserved.** `capitalizeWords` collapses runs to single
  spaces. Chosen for simplicity and tested explicitly so the behavior is unambiguous.

## Complexity

- Every function is O(n) in the length of the input string (regex passes are linear).

## What interviewers probe next

- *"Why not `[a-z0-9]` in slugify?"* — It drops accented and non-Latin letters entirely.
  `\p{L}\p{N}` + `u` is the unicode-correct class.
- *"What about emoji or surrogate pairs in `truncate`?"* — `.length` and `.slice` count
  UTF-16 code units, so an emoji can be split. A grapheme-aware version would use
  `Intl.Segmenter`; fine to name as the hardened path.
- *"Could `template` be injected?"* — It only substitutes known placeholders with string
  values; there is no eval. Escaping for HTML output would be the caller's job.
