# Solution notes — Index Signatures

## Approach

- **`Dictionary<T>`** — `Record<string, T>`, the canonical spelling of a string index
  signature.
- **`countBy`** — accumulate into a `Record<string, number>`. For each item, compute the
  key and write `counts[key] = (counts[key] ?? 0) + 1`. Under `noUncheckedIndexedAccess`
  the read is `number | undefined`, so `?? 0` seeds a fresh bucket.
- **`safeGet`** — `return dict[key]`. The index read is already `T | undefined`, so the
  return type is the read type — no assertion, no manual presence check.

## Key decisions & tradeoffs

- **`?? 0` over `|| 0`** — for counts they behave the same, but `??` is the correct habit:
  it only substitutes on `null`/`undefined`, so it survives a refactor where the stored
  value could legitimately be `0`. `||` would silently reset a real `0`.
- **Returning `T | undefined` instead of asserting** — `dict[key]!` would make the caller
  believe every key is present, reintroducing exactly the bug `noUncheckedIndexedAccess`
  prevents. The `undefined` in the signature is the truth; propagate it.
- **Object dictionary vs `Map`** — a plain record is spreadable, JSON-serializable, and
  fine for string keys. A `Map` is the better tool for non-string keys, when you need
  `.size`, or when `'__proto__'`/`'constructor'` keys are a concern. Naming that tradeoff
  is the senior signal; for this string-keyed, serializable contract the record is right.

## Complexity

- `countBy` is O(n) over `items` with O(1) work per element; `safeGet` is O(1).

## What interviewers probe next

- *"What does `noUncheckedIndexedAccess` change about `dict[key]`?"* — Without it the read
  is `T` and the missing-key case is invisible; with it the read is `T | undefined`,
  forcing the caller to handle absence. `safeGet`'s signature just reflects that.
- *"Why `??` and not `||` in `countBy`?"* — They coincide for counts, but `??` states the
  intent (only default on nullish) and won't misfire if the accumulator type ever admits
  a meaningful falsy value.
- *"When would you switch to a `Map`?"* — Non-string keys, heavy insert/delete churn,
  needing `.size`, or wanting to sidestep prototype-key hazards entirely. For a
  string-keyed, serializable dictionary the record is the lighter, idiomatic choice.
