# Solution notes — Closures and Factories

## Approach

Each factory closes over a single private variable and returns an object of methods that
are the only handles on it:

- `createCounter` holds `count`, seeded from `start`. `inc`/`dec` mutate and return via
  the `+=`/`-=` expressions; `reset` reassigns to `start`; `value` reads.
- `once` keeps a `called` flag and a `result` slot. The first invocation flips the flag,
  runs `fn.apply(this, args)`, and stores the result; every later call returns the stored
  value untouched.
- `createToggle` holds a boolean `state`, normalized through `Boolean` on the way in and
  in `set`. `toggle` flips, `value` reads, `set` coerces.

## Key decisions & tradeoffs

- **`called` flag, not `result === undefined`.** If `fn` legitimately returns `undefined`,
  a "have we computed it?" check based on the value would re-run `fn` forever. The
  separate boolean is the correct memoization guard — a classic interview trap.
- **`fn.apply(this, args)` in `once`.** Using a regular `function` (not an arrow) for the
  wrapper preserves the caller's `this`, so `once` works on methods too. The first call's
  arguments are forwarded; later arguments are deliberately ignored per the contract.
- **`Boolean(v)` over `if/else`.** Funneling coercion through one call keeps `set`
  branch-free and makes the "truthy/falsy" contract obvious.
- **Closure state over a class.** Nothing here needs `this`-bound instances or
  inheritance; a closure is the smaller, leak-proof encapsulation.

## Complexity

- Every method is O(1). Space is O(1) per instance.

## What interviewers probe next

- *"What if `once`'s `fn` throws on the first call?"* — This version marks `called` before
  invoking, so a throw leaves it "called" with `result` still `undefined`. Three defensible
  contracts, and the choice is the answer:
  1. **One attempt, silent after** (this version): simplest, but a failed initializer is
     indistinguishable from one that legitimately returned `undefined` — the failure mode
     is silent, which is the reason to be uneasy about it.
  2. **Cache the rejection and rethrow** the same error on every later call: keeps "runs
     once" honest and keeps the failure loud. Usually the best default.
  3. **Retry on throw** — set the flag only after a successful call: right when `fn` is a
     genuinely retryable side effect (opening a connection), wrong when it isn't
     idempotent, since "once" stops being a guarantee.
- *"Why is the flag set before the call rather than after?"* — Reentrancy. An `fn` that
  reaches its own wrapper would otherwise recurse until the stack blows; setting the flag
  first makes the inner call return the not-yet-assigned `result` and unwind. It is the
  same line that causes the throw behavior above — one decision, two consequences.
- *"Does `once` leak memory?"* — It closes over `fn` forever. For a wrapper held for the
  process lifetime over a closure capturing a large payload, releasing the reference
  (`fn = undefined`) after the first call is the hardened version.
- *"Why closures instead of a class?"* — True privacy without `#fields`, no `this` binding
  hazards, and each factory call is trivially independent — which the shared-state tests
  check directly.
- *"Could you expose `value` as a property instead of a method?"* — Yes, via a getter, but
  a method keeps the read explicit and avoids a live-binding footgun on destructuring.
