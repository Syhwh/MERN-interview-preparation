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
  invoking, so a throw leaves it "called" with `result` still `undefined`; a retry-on-
  throw variant would set the flag only after a successful call.
- *"Why closures instead of a class?"* — True privacy without `#fields`, no `this` binding
  hazards, and each factory call is trivially independent — which the shared-state tests
  check directly.
- *"Could you expose `value` as a property instead of a method?"* — Yes, via a getter, but
  a method keeps the read explicit and avoids a live-binding footgun on destructuring.
