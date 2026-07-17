# Solution notes — Searchable List (conditional rendering)

## Approach

The component owns one piece of state, `query`, and derives the matching rows with
`useMemo` (case-insensitive `includes`, empty query = all). Rendering is a single
three-way branch: `isLoading` → skeleton, else no matches → empty state, else the
results list. The branches are mutually exclusive, so no two states can show at
once.

Highlighting is a small pure helper: walk the label finding each case-insensitive
occurrence of the query, pushing plain text for the gaps and a `<mark>` (with the
*original* casing sliced out) for each hit. No `dangerouslySetInnerHTML` — just
React nodes.

Each row is its own `Row` component keyed by `item.id`, with a mount-only
`useEffect` that calls `onItemMount`. Keying by id means a row that survives a
filter change keeps its fiber and DOM — the effect doesn't re-fire — which is
exactly what the probe asserts.

## Key decisions & tradeoffs

- **Stable `id` keys, never index or query-derived.** An index key silently
  attaches a row's state to the wrong item when the list reorders; a key that
  embeds the query (`` `${query}-${id}` ``) remounts *every* row on *every*
  keystroke — throwing away DOM, focus, and state each time. `key={item.id}` keeps
  survivors mounted and only mounts/unmounts rows that actually enter or leave.
- **Highlight via real nodes.** Splitting on the match and emitting `<mark>`
  elements keeps the label as safe text — no XSS surface, and screen readers/CSS
  treat the mark correctly. `dangerouslySetInnerHTML` would be both a security and
  an escaping hazard for arbitrary labels.
- **Mutually exclusive branches.** Loading takes precedence over the empty state,
  which takes precedence over results. Collapsing them into one ternary chain
  makes the "can these overlap?" question answerable at a glance.
- **Skeleton marked `aria-busy`/`aria-hidden`.** The placeholder is visual only;
  hiding it from the accessibility tree stops assistive tech from announcing empty
  rows, and `aria-busy` signals the region is loading.
- **Filter in `useMemo`, not state.** Same derived-state discipline as elsewhere:
  the visible rows are a function of `items` + `query`, computed on render.

## Complexity

Filtering is O(n) per keystroke; highlighting is O(m) in each matching label's
length. Fine for typical lists. A very large dataset would debounce the query and
virtualize the rows.

## What interviewers probe next

- *"What actually goes wrong with index keys?"* — React matches old and new
  children by key. With index keys, deleting the first item shifts every following
  item to a new index, so React reconciles each fiber against a *different* item —
  DOM and local state (an open menu, an input value, focus) stick to the wrong row.
- *"Why not `dangerouslySetInnerHTML` for the highlight?"* — Labels can contain
  `<`, `&`, or attacker-controlled text; injecting HTML is an XSS vector and breaks
  escaping. Building nodes keeps everything as inert text.
- *"How would you handle 10k items?"* — Debounce the query (`useDeferredValue`),
  virtualize the list (render only visible rows), and possibly move filtering off
  the main thread or to the server.
- *"Overlapping matches or regex search?"* — Swap the `indexOf` walk for a regex
  with a global flag, being careful to escape user input and to advance past
  zero-width matches.
