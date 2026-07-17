# Solution notes — Recursion: Walking Nested Objects

## Approach

All four functions are the *same* recursive walk with a different action at each leaf.
The walk carries two things down the recursion: the current `node` and the `prefix` —
the dotted path accumulated so far. At each level it extends the path by one segment
(`join(prefix, key)`) and either recurses (container) or acts (leaf).

- **`deepEntries`** — push `[path, value]` at each leaf. Order is DFS document order:
  `Object.entries` yields object keys in insertion order and array items by index, so
  arrays and objects are walked uniformly with one call.
- **`deepMap`** — the one function that must *branch on shape*, because it rebuilds:
  `arr.map(...)` for arrays (stays an array), a fresh `{}` for objects (stays an object).
  It only ever assigns into freshly created containers, never into the input — that's the
  immutability guarantee, structural not defensive (no clone-then-overwrite).
- **`findPath`** — the search returns the moment a match is found: a non-null recursive
  result bubbles straight up (`if (found !== null) return found`), so subtrees after the
  hit are never visited. This is real short-circuiting, not `deepEntries(obj).find(...)`.
- **`flatten`** — identical to `deepEntries` but assigns `out[path] = value`, producing
  the path→leaf map.

**Container vs leaf** is one predicate: `Array.isArray(v) || isPlainObject(v)`. Everything
else — primitives, `null`, functions, `Date`/`Map`/class instances — is a leaf. Crucially
`null` is a leaf even though `typeof null === 'object'`, and empty `{}`/`[]` are
containers with zero leaves, so they simply produce nothing.

## Key decisions & tradeoffs

- **Path as an accumulator parameter** vs returning paths and prefixing on the way back
  up: threading `prefix` downward keeps each frame O(1) and reads naturally. The
  `join` helper centralizes the "no leading dot at the root" rule so it isn't duplicated.
- **`Object.entries` for reads, explicit branch for the rebuild.** For enumerate/search/
  flatten, arrays and objects can share `Object.entries` (arrays expose index keys). Only
  `deepMap` must distinguish them, because the *output* type has to match the input type —
  a fact you can't recover after the fact.
- **Numeric path segments, no brackets** (`a.b.0.c`). Chosen and tested explicitly. Dotted
  indices are simpler to produce and parse than a mixed `a.b[0].c` grammar; the tradeoff
  is ambiguity if an object literally has a key like `"0"`, which we accept as out of
  scope. (A bracket convention would remove that ambiguity — worth naming in an interview.)
- **Immutability by construction.** `deepMap` never touches the source; the test asserts
  the original object *and its nested references* are unchanged and that every rebuilt
  container is a new reference. No `structuredClone`, no `JSON.parse(JSON.stringify)`.

## Complexity

- All four: **O(n)** time where n is the total number of nodes, and **O(d)** stack depth
  where d is the maximum nesting depth. `findPath` is O(n) worst case but stops early on a
  match, so it's often far less in practice.

## Known limitation — cycles

These walks assume the input is **acyclic**. A self-reference (`o.self = o`) or a shared
container reached by two paths sends the recursion into infinite descent
(`RangeError: Maximum call stack size exceeded`). That's a deliberate scope choice: the
inputs here are config/JSON-shaped trees.

Making the walk cycle-safe is exactly what the senior **deep-clone**/**deep-equal**
exercises do — they carry a `WeakSet` (or `WeakMap` seen→copy) of visited containers and,
on re-encountering one, stop or reuse the existing copy instead of recursing. Add that
same `seen` set threaded through the recursion here and these functions become cycle-safe;
it's left out to keep the focus on the traversal shapes.

## What interviewers probe next

- *"What breaks on a cyclic input, and how would you fix it?"* — Infinite recursion / stack
  overflow. Thread a `WeakSet` of visited containers; skip (or reuse the copy for) any
  container already in it. See the deep-clone/deep-equal exercises.
- *"Why does `deepMap` have to branch on array-vs-object when the others don't?"* — Because
  it reconstructs the container; the output must be an array iff the input was. Reads can
  unify via `Object.entries`, but you can't rebuild the right type without knowing it.
- *"Is `findPath` actually short-circuiting?"* — Yes: it returns the first non-null result
  up the stack, so it never enumerates the full tree. `deepEntries(...).find(...)` would
  build the entire list first — same answer, wrong cost.
- *"How would you support a custom path separator or bracketed array indices?"* — Localize
  it in the `join` helper (and a matching parser if you also need `getIn`/`setIn`); the
  traversal itself doesn't change.
