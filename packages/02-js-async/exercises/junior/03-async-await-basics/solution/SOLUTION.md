# Solution notes — loadUserName / loadUserCity / alwaysAsync

## Approach

- **`loadUserName`** — `const user = await fetchUser(); return user.name`. `await` unwraps
  the fetched promise; the rest is plain property access.
- **`loadUserCity`** — two sequential awaits: `const user = await fetchUser(); const
  address = await fetchAddress(user.id); return address.city`. The second depends on the
  first, so they cannot overlap.
- **`alwaysAsync`** — `return value`. The `async` keyword wraps the return in a promise;
  a returned promise is awaited, so the caller always sees the unwrapped value.

## Key decisions & tradeoffs

- **async functions always return promises.** `alwaysAsync` isolates that rule — no
  `new Promise`, no `Promise.resolve`; the keyword does the wrapping.
- **Sequential is required here, not a smell.** `loadUserCity` needs `user.id` before it
  can fetch the address, so the awaits must be ordered. When steps are *independent*, you
  would run them together — that is the next exercise (04) and mid/03.
- **Rejections propagate for free.** No `try/catch` is needed: if an awaited promise
  rejects, the `async` function rejects with it automatically.

## Complexity

- O(1) awaits per call; `loadUserCity` holds at most one pending fetch at a time.

## What interviewers probe next

- *"When could two awaits run in parallel instead?"* — When they do not depend on each
  other: `const [a, b] = await Promise.all([fa(), fb()])`. Exercise 04 draws that line.
- *"What does `await` do to a non-promise?"* — It wraps it (`await 5` is `5`), so awaiting
  a plain value is harmless.
- *"Why is there no promise-of-a-promise?"* — Both `await` and an `async` return flatten
  one level, so nesting collapses automatically.
