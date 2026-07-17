# Solution notes — Functional Helpers

## Approach

- `pipe` returns a closure over `fns`. With an empty list it returns the first argument
  (identity). Otherwise it `reduce`s: the first function is called with *all* the initial
  arguments (`fn(...args)`), and every subsequent function receives the single accumulated
  value.
- `compose` is `pipe` with the function list reversed — no duplicated logic, so the
  identity and single-function behaviours come for free.
- `memoizeSimple` closes over a `Map` and checks `cache.has(arg)` before computing. Using
  `has`/`get` (not truthiness) means cached values of `0`, `false`, `''`, `null`, or
  `undefined` are served correctly.
- `negate` returns `(...args) => !pred(...args)` — the `!` guarantees a real boolean even
  when the predicate returns a truthy/falsy non-boolean.
- `tap` calls `fn(value)` and returns `value`, deliberately discarding `fn`'s return.

## Key decisions & tradeoffs

- **`reduce`/reversed-`pipe` over hand-rolled loops.** The empty-chain identity case is
  just "reduce with nothing to do", so there's no special path to get wrong. Defining
  `compose` in terms of `pipe` keeps a single source of truth for the threading logic.
- **All-args to the head only.** A pipeline's first stage often takes multiple arguments
  (`(a, b) => ...`), but downstream stages are unary. Forwarding `...args` to `fns[0]`
  and single values afterwards matches how these helpers are used in practice.
- **`Map` over `{}` for the cache.** A `Map` preserves key type and SameValueZero
  semantics (so `1` and `'1'` don't collide, `NaN` keys work), where an object would
  coerce every key to a string and inherit prototype keys.

## Complexity

- `pipe`/`compose`: O(n) in the number of functions per call.
- `memoizeSimple`: O(1) amortized per call; O(distinct keys) space.
- `negate`/`tap`: O(1) wrappers.

## What interviewers probe next

- *"Why does `compose` just reverse and call `pipe`?"* — Composition is associative and
  the only difference between the two is application order. One implementation, two names.
- *"What are the limits of `memoizeSimple`?"* — Single argument, and object keys are held
  strongly (a `Map` won't let them be GC'd). Multi-arg or leak-free keying needs a
  resolver or `WeakMap` — that's the senior-tier `memoize` exercise.
- *"Could `tap` support async side effects?"* — As written it fires and forgets. An async
  variant would `await fn(value)` before returning, at the cost of making the pipe async.
