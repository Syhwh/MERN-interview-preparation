# Solution notes — Branded Types

## Approach

**Branding** is a phantom intersection: `Brand<T, B> = T & { readonly __brand: B }`.
The `__brand` member never exists at runtime — the value stays a plain `string` — but
its presence in the *type* makes `UserId` and `OrderId` structurally distinct, because
`{ __brand: 'UserId' }` is not assignable to `{ __brand: 'OrderId' }`. The only way to
obtain a branded value is the smart constructor, which validates and then performs the
one sanctioned cast (`raw as UserId`). Casts are the escape from the type system, so
they live in exactly two places: the validated constructors (guarded by a regex) and
the explicitly-named `unsafe*` hatches.

`InvalidIdError` is a real `Error` subclass carrying `.value`, so callers can log or
surface the offending input without string-scraping the message.

**Money** reuses the same "put the invariant in the type" idea for currency.
`Money<C extends Currency>` carries the currency as a type parameter, and `add`'s
signature is the whole trick:

```ts
add<C extends Currency>(a: Money<C>, b: Money<NoInfer<C>>): Money<C>
```

`C` is inferred from `a` only; `NoInfer<C>` stops `b` from widening `C` to the union
`'USD' | 'EUR'`. So `add(usd, eur)` fails to compile — no runtime currency check
needed, the mismatch can't reach runtime.

**Exact arithmetic.** `multiply` must never touch IEEE-754 on the money path. `factor`
is decomposed into an exact rational `num / den` (bigints) by reading its decimal
string — including expanding scientific notation like `1e-7`. Then
`amountMinor * num` is an exact bigint product, and `divRoundHalfEven` divides by `den`
with explicit ties-to-even: round up when twice the remainder exceeds the divisor, or
equals it *and the quotient is odd*. Sign is handled by working on magnitudes and
reapplying at the end, so negatives round symmetrically.

**Formatting** asks `Intl.NumberFormat.resolvedOptions()` for the currency's own
minor-unit digit count (USD → 2, JPY → 0), builds the exact decimal string from the
bigint, and hands that string to `format` — so a 17-digit amount that overflows
`Number` still renders precisely.

## Key decisions & tradeoffs

- **String intersection brand vs. unique `symbol` brand**: a `symbol`-keyed brand
  (`{ [tag]: B }`) is slightly harder to forge by hand-writing an object literal, but
  it complicates declaration files and cross-module identity. For a single-package
  toolkit the `readonly __brand: string-literal` form is idiomatic, zero-runtime, and
  what most codebases (and libraries like `type-fest`) use. Either is defensible;
  this one optimizes for readability.
- **`NoInfer` vs. a phantom witness parameter**: pre-5.4 you'd pin `C` with a helper
  type or a redundant parameter. `NoInfer` (TS 5.4+) says the intent directly in the
  signature — the second argument contributes no inference. Cleaner and self-documenting.
- **Rational decomposition vs. `Math.round(Number(amount) * factor)`**: the naive
  version loses precision above 2^53 and mis-rounds halves (JS `Math.round` is
  round-half-up, and float representation makes `0.5` cases unpredictable). The bigint
  path is exact and lets us implement banker's rounding deliberately.
- **`unsafe*` in the public API**: escape hatches are honest. Hiding them just pushes
  people to `as UserId` casts scattered everywhere; a named, greppable
  `unsafeUserId` documents intent and gives you one place to audit.

## Complexity

- Constructors/`add`/`money`: O(1) plus O(length) regex.
- `multiply`: O(digits of factor + digits of amount) bigint arithmetic — exact,
  no float.
- `format`: O(digits of amount) to build the string, plus `Intl` formatting.

## What interviewers probe next

- *"Can someone forge a `UserId` with `{ __brand: 'UserId' }`?"* — Not as a string;
  the intersection requires the value to also *be* a string, so only the `as` cast
  (inside our constructors) produces one. That's why the cast surface is kept tiny.
- *"Why `NoInfer` instead of just `add(a: Money<C>, b: Money<C>)`?"* — With a single
  `C` inferred from both args, TS widens `C` to `'USD' | 'EUR'` and *accepts* the
  mismatch. `NoInfer` pins `C` to the first argument so the second must match it.
- *"How do banker's rounding and `Intl`'s rounding interact?"* — We round to the
  minor unit ourselves (banker's), so `Intl` only formats an already-integer minor
  amount; its own `roundingMode` never fires. If you skipped our rounding and passed
  a fraction, `Intl`'s default (half-expand) would disagree.
- *"What about currencies with 3 minor digits (e.g. BHD, KWD)?"* — `format` already
  reads the scale from `Intl`, so it's correct; `multiply` is scale-agnostic (it
  works in whatever minor unit you store). Only the `Currency` union would grow.
