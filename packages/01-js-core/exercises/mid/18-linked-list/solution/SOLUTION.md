# Solution notes — Singly Linked List

## Approach

Three private fields carry the whole structure: `#head`, `#tail`, and `#size`. Keeping a
`#tail` pointer is what buys O(1) `push`, and the `#size` counter makes `size` and the
`get` bounds check O(1). Nodes are plain `{ value, next }` objects — no `prev`, no backing
array.

The delicate part of every method is keeping `#head`, `#tail`, and `#size` mutually
consistent across the empty and single-element boundaries:

- **`push`**: link the old tail to the new node (or set `#head` if the list was empty),
  then move `#tail`.
- **`unshift`**: new node points at the old head; if the list was empty, it's also the
  tail.
- **`shift`**: advance `#head`; if that empties the list, null out `#tail` too — otherwise
  a later `push` would append to a detached, garbage node.
- **`pop`**: the singly-linked cost center. With no `prev` pointers we must walk from the
  head to the second-to-last node — O(n). The single-element case is handled first so we
  never dereference past the head.
- **`reverse`**: the classic three-pointer walk (`prev`/`curr`/`next`). Set `#tail` to the
  old head up front, relink each `next` backward, then set `#head` to the final `prev`.
  O(n) time, O(1) space, entirely in place.
- **iteration**: a generator walks `next` from the head; `toArray` is just `[...this]`, so
  there's one traversal implementation and `for...of`/spread/`Array.from` all work.

## Key decisions & tradeoffs

- **`#tail` pointer**: makes `push`/`unshift` O(1). The price is remembering to reset it in
  `shift`/`pop` when the list empties — the single most common linked-list bug, so both
  paths handle it explicitly.
- **O(n) `pop`**: inherent to a singly linked list — you can't step backward from the tail.
  A doubly linked list (or storing `tail.prev`) makes it O(1) at the cost of an extra
  pointer per node and more relinking everywhere else.
- **`get` bounds check before walking**: `Number.isInteger(i) && 0 <= i < size` rejects
  negatives, fractions, and overruns without walking off the end.
- **Private fields**: `#head`/`#tail`/`#size` can't be corrupted from outside, so the
  invariants the methods maintain actually hold.

## Complexity

| op | cost |
|----|------|
| `push`, `unshift`, `shift`, `size` | O(1) |
| `pop` | O(n) — must find the second-to-last node |
| `get(i)`, `toArray`, iteration, `reverse` | O(n) |

Space: O(1) extra for every operation (reverse included).

## What interviewers probe next

- *"Why is `pop` O(n) but `shift` O(1)?"* — Singly linked nodes only point forward; the
  tail can't find its predecessor without a full walk, but the head can advance trivially.
- *"Make `pop` O(1)."* — Go doubly linked (each node gets `prev`), so the tail's
  predecessor is one hop away; trade memory and relink complexity for it.
- *"What's the classic bug here?"* — Forgetting to reset `#tail` (or `#head`) when the list
  becomes empty, leaving a dangling pointer that corrupts the next `push`.
- *"Why keep a `#size` counter instead of counting on demand?"* — O(1) `size` and O(1)
  bounds checks; the counter just has to be updated on every mutation.
