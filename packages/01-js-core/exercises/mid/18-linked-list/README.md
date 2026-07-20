# 18 — Singly Linked List

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: linked lists, pointer manipulation, in-place reversal, iterables

## Statement

A singly linked list is the canonical pointer-plumbing exercise: each node holds a value
and a `next` reference, and the list keeps a `head` (and, for O(1) appends, a `tail`). It's
rarely the right production data structure, but implementing one cleanly proves you can
reason about references, boundary conditions (empty, single element), and in-place
mutation without leaking or losing nodes.

Implement a `LinkedList` class with the operations below. Track a `size` so it's O(1).

## Requirements

1. `push(value)` — append to the tail. Returns the new `size`.
2. `pop()` — remove and return the tail value; `undefined` if empty.
3. `unshift(value)` — prepend to the head. Returns the new `size`.
4. `shift()` — remove and return the head value; `undefined` if empty.
5. `get(i)` — return the value at index `i` (0-based); `undefined` if `i` is out of range
   (negative or `>= size`).
6. `toArray()` — return the values as a plain array, head to tail.
7. `reverse()` — reverse the list **in place** and return `this` (chainable).
8. `get size` — the number of elements (O(1)).
9. The list is **iterable** (`for...of`, spread) yielding values head to tail.

## Edge cases you must handle

- `pop()` / `shift()` on an empty list return `undefined` and keep `size` at 0.
- Single-element list: `pop`/`shift` empties it and correctly resets both head and tail.
- `reverse()` on empty, one-element, and many-element lists; `reverse()` twice is the
  identity.
- `get(i)` with a negative, out-of-range (`i >= size`), or **non-integer** (`1.5`, `NaN`)
  index returns `undefined`.
- After `pop`/`shift`/`reverse`, `head`/`tail`/`size` stay consistent (a subsequent
  `push` still lands at the real tail).
- **Any value type is storable**, including `undefined`, `null`, `NaN`, and objects.
  Values are held **by reference** (never cloned or mutated). Because a stored `undefined`
  is indistinguishable from the empty-return `undefined`, callers use `size` — not the
  return value — to tell an empty list from a list holding `undefined`.
- The list is **re-iterable**: each `for...of` / spread starts a fresh walk from the head,
  and `toArray()` matches the current iteration order (including after `reverse()`).
- Large lists (100k+ nodes) must not overflow the stack — `reverse()` and iteration are
  **iterative/generator-based**, not deeply recursive.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Singly linked (nodes have `value` + `next` only) — no `prev` pointers, no backing array.
- Maintain `head`, `tail`, and `size` so `push`/`unshift`/`shift`/`size` are O(1).
- `reverse()` must relink nodes in place — no rebuilding from an array.

## Example

```js
const list = new LinkedList()
list.push(1)          // size 1
list.push(2)          // size 2
list.unshift(0)       // size 3
list.toArray()        // [0, 1, 2]
list.get(1)           // 1
list.pop()            // 2
list.shift()          // 0
list.push(9)
list.reverse()        // relinks in place, returns the list
[...list]             // [9, 1]
```

## What a strong answer looks like

- Keeps `head`, `tail`, and `size` in sync on every mutation, and resets `tail` to `null`
  when the list becomes empty (the classic bug: forgetting `tail` on the last `pop`).
- Implements `reverse()` with the three-pointer (`prev`/`curr`/`next`) walk and swaps
  `head`/`tail` — O(n) time, O(1) space, no array round-trip.
- Makes the list iterable with a generator that walks `next`, so `for...of`, spread, and
  `Array.from` all work and `toArray` can reuse it.
- Guards `get(i)` against negative and out-of-range indices instead of walking off the end.
- Accepts that `pop()` is O(n) on a singly linked list (must find the second-to-last node)
  and can say why a doubly linked list or a tail-`prev` would make it O(1).

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/18-linked-list` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/18-linked-list` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
