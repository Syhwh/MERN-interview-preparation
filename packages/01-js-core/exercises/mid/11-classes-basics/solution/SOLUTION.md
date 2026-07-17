# Solution notes — Class Basics: BankAccount

## Approach

The whole exercise is about a single invariant — the balance is only ever changed by a
method that validates first. `#balance` is a real private field, so there is no way to
reach it except through `deposit`, `withdraw`, and the `balance` getter.

Both mutators share the same guard: `if (!(amount > 0)) throw`. Writing the comparison as
`!(amount > 0)` rather than `amount <= 0` is deliberate — it also rejects `NaN`, because
`NaN > 0` is `false`. `withdraw` adds a second guard (`amount > this.#balance`) and, like
the deposit guard, runs it **before** touching the field, so a rejected withdrawal can
never leave the balance in a half-updated state.

`fromCents` is a static factory: it belongs on the class (construction logic), and
returning `new BankAccount(...)` keeps the constructor as the single source of truth for
the non-negative invariant.

## Key decisions & tradeoffs

- **`#balance` vs `_balance`**: the `#` field is enforced by the language — it is not an
  own enumerable property, so it never appears in `Object.keys`, object spread, or
  `JSON.stringify(account)` (which yields `'{}'`). A `_balance` convention leaks through
  all three and can be reassigned by anyone.
- **`RangeError` over a bare string or generic `Error`**: the failures are all
  out-of-range values, and a typed error lets callers `catch`/discriminate.
- **Getter, no setter**: exposing `balance` read-only means the invariant genuinely
  cannot be bypassed. In strict mode (all ESM), assigning to it throws.
- **Money as a `number`**: fine for the exercise, but worth flagging that real ledgers
  store integer minor units (cents) to dodge floating-point drift — which is exactly why
  `fromCents` exists as the honest entry point.

## Complexity

Every operation is O(1). No allocation beyond the instance itself.

## What interviewers probe next

- *"Why `!(amount > 0)` instead of `amount <= 0`?"* — The negated form rejects `NaN` too;
  `NaN <= 0` is `false`, so the naive check would silently accept `NaN`.
- *"How is `#balance` different from a `_balance` convention?"* — Hard privacy enforced by
  the runtime vs. a gentleman's agreement; the private field is invisible to reflection
  and serialization and cannot be accessed from another class.
- *"Would you store money as a float?"* — No; integer cents avoid rounding errors.
  `fromCents` hints at the minor-unit representation a production system would use.
- *"What if two deposits race?"* — JS is single-threaded per event-loop turn, so
  synchronous mutations can't interleave; the interesting version is async transfers,
  which need a queue or optimistic-concurrency check.
