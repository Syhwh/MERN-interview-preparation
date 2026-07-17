# 08 — Searchable List (conditional rendering)

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: conditional rendering, list keys, substring highlighting, empty/loading states

## Statement

A search-as-you-type list has four visual states packed into one component:
results, a highlighted match, an empty state, and a loading skeleton. The
interesting parts are getting the conditional branches right and — the classic
list bug — keying rows so that survivors don't remount as the list changes.

Build `SearchableList`. It owns the query, filters `items` by it, highlights the
matched substring, and renders the right state for the situation.

Implement in `src/index.tsx`:

```ts
export function SearchableList(props: {
  items: Item[]
  isLoading?: boolean
  onItemMount?: (id: string) => void
}): ReactNode
```

```ts
interface Item { id: string; label: string }
```

## Requirements

1. **Search box.** A controlled `searchbox` with accessible name `"Search"`.
2. **Filter.** Show items whose `label` contains the query as a case-insensitive
   substring. An empty/whitespace query shows everything.
3. **Highlight.** In each matching row, wrap every occurrence of the matched
   substring in a `<mark>` element, preserving the label's original casing. With
   an empty query, render no `<mark>`s.
4. **Results list.** A `list` with accessible name `"results"`; each row is a
   `listitem` containing the (highlighted) label.
5. **Empty state.** When the filter matches nothing, render the text
   `No results.` instead of the results list.
6. **Loading skeleton.** When `isLoading` is true, render a skeleton (a
   `list` with accessible name `"loading"` and `aria-busy="true"`, containing
   placeholder rows tagged `data-testid="skeleton-row"`) **instead of** the
   results or empty state — never the real items.
7. **Stable keys.** Key rows by `item.id` so a row that survives a filter change
   is not unmounted and remounted. `onItemMount(id)` (when provided) fires once
   per row mount, so tests can prove survivors don't remount.

## Edge cases you must handle

- Query matches nothing → the `No results.` empty state, not an empty list.
- `isLoading` → skeleton only; no real rows, no empty state.
- Empty query → all rows, zero `<mark>`s.
- A surviving row is **not** remounted when the filter narrows (stable key).
- A row that leaves and later re-enters the list mounts afresh.

## Constraints

- React 19. Keys are `item.id` — never the array index, never a value derived
  from the query (which would remount every row on each keystroke).
- The highlight must not use `dangerouslySetInnerHTML`; build real elements.

## Example

```tsx
<SearchableList items={[
  { id: 'apple', label: 'Apple' },
  { id: 'cherry', label: 'Cherry' },
]} />
// type "err" → one row: Ch<mark>err</mark>y
// type "zzz" → "No results."
// isLoading → three skeleton rows
```

## What a strong answer looks like

- Clear conditional branches — loading → empty → results — that never overlap.
- Highlighting built from real text nodes and `<mark>` elements (split on the
  match, keep original case), not `dangerouslySetInnerHTML`.
- Rows keyed by a stable domain id, so survivors keep their DOM and state across
  filtering; understands why index/query-derived keys cause remounts and lost
  state.
- The filter derived with `useMemo` from `items` + query, not stored in state.
- A skeleton that stands in for the results region and is marked `aria-busy` /
  `aria-hidden` so assistive tech isn't fed placeholder noise.

## Run

- `pnpm vitest run packages/06-react/exercises/mid/08-conditional-lists` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/08-conditional-lists` verifies the reference.
