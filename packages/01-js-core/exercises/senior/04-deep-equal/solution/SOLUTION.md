# Solution notes — Deep equality with cycles

## Approach

The function is a small pipeline of gates followed by a per-type dispatch:

1. **SameValueZero fast path** — `x === y || (x !== x && y !== y)` settles every
   primitive comparison (including `NaN`/`NaN` and `+0`/`-0`) and every
   reference-identical object in one check. After it, both sides are guaranteed
   *distinct* values.
2. **Object gate** — if either side is `null` or not an object, they can't be
   deeply equal (this is also where functions fall out: two distinct function
   references are never equal).
3. **Prototype identity gate** — `Object.getPrototypeOf(a) !==
   Object.getPrototypeOf(b)` → false. One early check eliminates half the edge
   matrix: object vs array, `{}` vs `Object.create(null)`, class instance vs
   literal, `Uint8Array` vs `Int8Array`, boxed vs plain.
4. **Cycle bookkeeping** — a `WeakMap<object, WeakSet<object>>` of pairs *currently
   on the comparison stack*. Re-entering a pending pair means we walked a cycle:
   return `true` (coinductive assumption — any real difference will surface through
   some non-cyclic field). The mark is removed in a `finally` when the pair's frame
   unwinds; see tradeoffs for why that matters.
5. **Dispatch** — Date (by `getTime()` under SameValueZero, so two invalid dates
   match), RegExp (`source` + `flags`), boxed primitives (`valueOf()` under
   SameValueZero), arrays (length + per-index `in` checks so holes only match
   holes), Map (size + `b.has(key)` — `Map.has` *is* SameValueZero, giving identity
   key matching for free — then deep-compare values), Set (greedy bipartite match
   with consumed partners), ArrayBuffer/TypedArray/DataView (byte-wise over the
   view's own range), and finally generic objects (own enumerable string + symbol
   keys, key-count check, `Object.hasOwn` before reading).

## Key decisions & tradeoffs

- **Pending-pairs, not visited-pairs.** The subtle bug in most cyclic `deepEqual`
  implementations: marking a pair and *leaving* the mark. Set matching re-compares
  pairs legitimately (probe object A against candidates B1, B2, …), so a stale mark
  from a comparison that returned `false` would answer `true` on the next probe.
  Marks here live exactly as long as their stack frame (`try`/`finally`), which
  makes them purely a cycle detector, never a result cache. A test pins this.
- **Greedy Set matching is O(k²) but correct.** Deep equality is reflexive,
  symmetric, and transitive, so set members partition into equivalence classes —
  any partner within a class is interchangeable, and greedy choice can't paint you
  into a corner. Consuming partners (`used[]`) makes multiplicity count: two
  distinct-but-equal members need two partners. Hashing members to reduce k² needs
  a structural hash function — a bigger project than the equality itself.
- **Map keys by identity, values deep.** Matching Map keys *deeply* would inherit
  the Set problem (quadratic pairing) and contradict how Maps actually behave —
  two structurally equal key objects are distinct entries in a real Map. Following
  the container's own semantics keeps `deepEqual(m1, m2)` aligned with what code
  using those maps observes. Sizes equal + every `a`-key present in `b` implies
  the key sets are identical, so one directional pass suffices.
- **Byte-wise typed arrays.** Comparing bytes is type-agnostic (one code path for
  all eleven view types plus DataView) and honest about what a binary buffer *is*.
  The cost: `-0` and `+0` differ in their sign bit, and exotic NaN payloads differ,
  so `Float64Array` comparisons are stricter than SameValueZero element-wise
  comparison would be. That's a documented, defensible line to draw — say it out
  loud before the interviewer finds it.
- **Enumerability as the property filter** matches what spread, `Object.keys`, and
  structured clone consider "the data" — non-enumerable props are metadata.

## Complexity

- Time: O(n) over the combined structure size for everything except Sets, which
  are O(k²) deep comparisons per set of size k (see above). Cycle checks are O(1)
  amortized per pair.
- Space: O(depth) recursion plus O(width of the current path) in the pending map.
  `WeakMap`/`WeakSet` guarantee the tracker retains nothing after — or even
  during — the walk.

## What interviewers probe next

- *"Why is `JSON.stringify(a) === JSON.stringify(b)` wrong?"* — Order-sensitive
  (`{a,b}` vs `{b,a}` serialize differently), silently drops `undefined`, symbol
  keys, and functions, turns `NaN` into `null`, throws on cycles and BigInt, and
  can't represent Map/Set/TypedArray at all. It's a different (lossy) equivalence
  relation, not an implementation shortcut.
- *"Two structures with different cycle *lengths* — `a.self = a` vs
  `b.next.next === b`?"* — This implementation says equal when they're bisimilar:
  every observation you can make by walking one can be made on the other. That's
  the coinductive definition; if you need graph-isomorphism semantics (cycle
  lengths must match), you must compare node identity maps, which is a much
  stronger and rarely wanted notion.
- *"How would you support class instances with custom equality?"* — A protocol:
  check for a `[Symbol.for('equals')]` / `equals(other)` method at the dispatch
  step before the generic object path (that's how Immutable.js and Java-style
  value objects integrate). Alternatively an options bag with a `customCompare`
  hook — but then callers own the recursion contract.
- *"Recursion depth on a 100k-deep linked list?"* — Stack overflow. The fix is an
  explicit work stack of pairs; the pending-map logic transfers unchanged (push =
  mark, pop = unmark). Worth mentioning, not worth writing in an interview.
