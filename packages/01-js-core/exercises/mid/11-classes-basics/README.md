# 11 — Class Basics: BankAccount

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: classes, private fields, encapsulation, static factory, invariants

## Statement

A `BankAccount` is the classic worked example for encapsulation: money is the one thing
you cannot let callers reach in and mutate directly. Every change must go through a
method that enforces the invariants — you can't deposit nothing, you can't withdraw more
than you have, and the balance can never be observed or set from the outside.

Implement a `BankAccount` class that holds its balance in a **private field** (`#balance`)
and exposes only the operations that keep the account consistent.

## Requirements

1. `new BankAccount(initial = 0)` starts the account with `initial`. A negative `initial`
   throws a `RangeError`.
2. `deposit(amount)` adds `amount` to the balance. `amount` must be a positive number;
   otherwise throw a `RangeError`. Returns the new balance.
3. `withdraw(amount)` subtracts `amount`. `amount` must be positive **and** must not
   exceed the current balance (no overdraft); either violation throws a `RangeError` and
   leaves the balance unchanged. Returns the new balance.
4. `get balance` returns the current balance (read-only — there is no setter).
5. `static fromCents(cents)` builds an account from an integer cent amount
   (e.g. `fromCents(1050)` → balance `10.5`).
6. The balance is stored in a true private field `#balance` — it must not be reachable,
   enumerable, or serializable from outside the instance.

## Edge cases you must handle

- `deposit(0)`, `deposit(-5)`, `withdraw(0)`, `withdraw(-5)` all throw.
- Withdrawing more than the balance (overdraft) throws and the balance is unchanged — and
  stays usable for a subsequent valid withdrawal (validation happens **before** mutation).
- `new BankAccount(-1)` throws; `new BankAccount(NaN)` throws.
- `NaN` amounts are rejected (they are not positive).
- `fromCents` propagates the `RangeError` for a negative cent amount.
- Instances are independent: operating on one account never changes another's balance.
- The private balance does not leak: `Object.keys(account)` and
  `Object.getOwnPropertyNames(account)` are empty, `{ ...account }` is `{}`, and
  `JSON.stringify(account)` is `'{}'`. `balance` is read-only (no working setter).

## Constraints

- No external libraries. Plain modern JS (ESM).
- Use a real `#`-private field, not a naming convention like `_balance`.
- Throw `RangeError` (not a bare string) for every invariant violation.

## Example

```js
const acc = new BankAccount(100)
acc.deposit(50)   // 150
acc.withdraw(30)  // 120
acc.balance       // 120

acc.withdraw(999) // throws RangeError — balance still 120

BankAccount.fromCents(1050).balance // 10.5
```

## What a strong answer looks like

- Uses `#balance` and guards every mutation with a single positive-number check
  (`amount > 0` naturally rejects `0`, negatives, and `NaN`).
- Validates **before** mutating so a rejected `withdraw` can't leave the balance dirty.
- Exposes `balance` as a getter with no setter, so the invariant can't be bypassed.
- `fromCents` is a `static` factory returning a `new BankAccount(...)` rather than a
  free function, keeping construction logic on the class.
- Knows why `#balance` is genuinely private: it is not an own enumerable property, so it
  never shows up in `Object.keys`, spreads, or `JSON.stringify`.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/11-classes-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/11-classes-basics` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
