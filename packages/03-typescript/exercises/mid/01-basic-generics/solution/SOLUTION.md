# Solution notes — Basic Generics

## Approach

Four one-liners and a small class. The whole point is letting the type parameter
flow so callers get precise types with zero annotation at the call site.

- **`identity`** — `return x`. The value of `<T>` is that the return type equals the
  argument type; without it the function would erase to `unknown`.
- **`first` / `last`** — index into the array. Under `noUncheckedIndexedAccess`,
  `arr[0]` and `arr[arr.length - 1]` are typed `T | undefined` automatically, so the
  empty-array case is handled by the type system rather than a runtime `if`.
- **`Stack<T>`** — a private `#items: T[]` array. `push`/`pop` delegate to the native
  array methods (`Array.prototype.pop` already returns `T | undefined`), `peek` reads
  the last index, `size` reads `length`.

## Key decisions & tradeoffs

- **`readonly T[]` on `first` / `last`** documents and enforces that the inputs are
  never mutated, and still accepts mutable arrays (a mutable array is assignable to a
  readonly one).
- **Private field (`#items`) over a public property** — a public array would let a
  caller bypass the LIFO contract (`stack.items.unshift(...)`). `#items` is truly
  private (enforced at runtime, not just by `private`).
- **No manual length checks** — reaching for `if (arr.length === 0) return undefined`
  duplicates what `noUncheckedIndexedAccess` already guarantees. Fewer branches, same
  correctness.

## Complexity

- `identity`, `first`, `last`, and every `Stack` method are O(1).

## What interviewers probe next

- *"Why `T | undefined` instead of throwing on an empty array?"* — Returning a value
  keeps the function total (no exceptions to handle) and composes better; the type
  forces the caller to consider the empty case, which is the safer default for a
  general-purpose helper.
- *"What does `noUncheckedIndexedAccess` change here?"* — Without it, `arr[0]` is typed
  `T` and the `| undefined` would be a lie the compiler couldn't catch. With it, the
  signature and the runtime agree.
- *"`#items` vs `private items`?"* — `private` is compile-time only and erases; `#items`
  is a real private slot enforced at runtime, so it can't be reached even via `any` or
  from JS callers.
