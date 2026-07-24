# Solution notes — Value vs Reference

## Approach

Every function returns a **new** value built from the input, so the caller's original
object/array is never touched:

- `withUpdatedField` → `{ ...obj, [key]: value }`: spread copies the existing entries into
  a fresh object, then the computed key overwrites or adds the one field.
- `appended` → `[...arr, item]`: spread copies the elements into a new array with `item`
  on the end. (`push` would mutate and return a length, not the array.)
- `removedAt` → `arr.filter((_, i) => i !== index)`: `filter` always returns a new array,
  keeping every position except the one being dropped.

## Key decisions

- **Copy, then change — never change in place.** Objects and arrays are held by
  *reference*: `const b = a` makes `b` point at the *same* object, so `b.x = 1` also
  changes `a.x`. Spread (`{...a}`, `[...a]`) makes a genuine (shallow) copy, breaking that
  shared reference so edits to the copy can't leak back.
- **Prefer non-mutating methods.** `map`, `filter`, and spread return new values;
  `push`, `splice`, `sort`, and direct assignment mutate. When the contract says "don't
  mutate", reach for the first group.
- **Out-of-range `removedAt` is a no-op copy**, not an error — `filter` naturally keeps
  everything when no index matches.

## What interviewers probe next

- *"Why does `const b = a; b.x = 1` also change `a`?"* — Both names hold the same
  reference; there is only one object. A copy gives you a second object to edit safely.
- *"Is spread a deep copy?"* — No, it is **shallow**. Nested objects/arrays are still
  shared references; a nested edit would leak. Deep copies need `structuredClone` or a
  recursive copy.
- *"When would `push`/`splice` be fine?"* — On an array you own locally and haven't handed
  out. The danger is mutating a value the caller still holds.
