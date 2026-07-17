# Solution notes — Generic Classes

## Approach

Three containers, each demonstrating a different generic idiom.

- **`Box<T>`** is the minimal functor: `map<U>` applies a function and returns a
  **new** `Box<U>`. The type parameter changes with the transform, which is the
  whole point — the compiler tracks `number -> string` for you.
- **`Result<T, E = Error>`** is modelled as an abstract base with two concrete arms,
  `Ok<T, E>` and `Err<T, E>`. `isOk(): this is Ok<T, E>` is a genuine type guard:
  inside `if (r.isOk())` the compiler narrows `r` to `Ok`, exposing `.value`. `map`
  and `unwrapOr` are polymorphic — `Ok` runs the function / returns the value, `Err`
  short-circuits and re-tags the error. Static `ok`/`err` are the construction
  surface; `E = Error` and `T = never` defaults keep the ergonomic call sites clean.
- **`TypedMap<K, V>`** delegates to a private `Map`, exposing a small typed surface.
  `set` returns `this` for chaining; the iterator methods return arrays so callers
  never touch the live `Map`.

## Key decisions & tradeoffs

- **Two arms vs. one class with a boolean**: splitting into `Ok`/`Err` is what makes
  `isOk` narrow. A single class with `ok: boolean` and optional `value`/`error`
  would compile, but `isOk` could not expose `value` without a cast — the guard
  would be cosmetic. The abstract base keeps `Result<T, E>` as the shared type.
- **Both `isOk` and `isErr` as guards**: because `Result` is an abstract *class*, not
  a union type, `!isOk()` does not narrow to `Err` (you can't subtract a subclass
  from a base type). A dedicated `isErr(): this is Err<T, E>` is what lets the failure
  branch reach `.error`.
- **`map` on `Err` re-tags to `Err<U, E>`**: the success type changes even though no
  value exists, so the result stays assignable to `Result<U, E>` — no `any`, no cast.
- **`Box.map` returns new**: immutability makes chaining safe and reasoning local.
- **`TypedMap` returns arrays, not iterators**: a small ergonomic choice that also
  prevents leaking the backing `Map`'s live iterators.

## Complexity

- `Box` ops: O(1). `TypedMap` `set/get/has/delete`: O(1); `keys/values/entries`:
  O(n) to materialise the array. `Result` ops: O(1).

## What interviewers probe next

- *"Why is `isOk` a type guard and not just `this.ok`?"* — `this.ok` narrows only if
  `Result` is a discriminated *union* type; here `Result` is an abstract class, so a
  method guard (`this is Ok`) is what carries the narrowing.
- *"Could `Result` be a plain discriminated union instead?"* — Yes:
  `type Result = { ok: true; value } | { ok: false; error }`. Trade methods for
  free `.ok` narrowing; you lose `map`/`unwrapOr` as methods (they become helpers).
- *"What about `map` chaining errors (flatMap/andThen)?"* — Add
  `andThen<U>(fn: (t: T) => Result<U, E>)`; `Ok` calls `fn`, `Err` passes through —
  the monadic bind that makes `Result` composable.
