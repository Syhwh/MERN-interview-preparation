# 07 — Product List (derived state done right)

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: derived state, useMemo, the "don't store derived data in state" anti-pattern, controlled inputs

## Statement

A `ProductList` receives products as props and lets the user filter by name and
choose a sort order. The list that renders is a **function of** the products plus
the local filter/sort state — it is *derived*, not stored.

The tempting anti-pattern is to keep the filtered/sorted array in its own
`useState` and resync it with a `useEffect` whenever the query, sort, or props
change. That's a second source of truth: it drifts, adds an extra render, and is
stale for a frame after props change. The right shape is to compute the display
array during render, memoized with `useMemo` on its actual inputs.

Implement in `src/index.tsx`:

```ts
export function ProductList(props: {
  products: Product[]
  onRenderDerivation?: () => void
}): ReactNode
```

```ts
interface Product { id: string; name: string; price: number }
type SortKey = 'name' | 'price'
```

## Requirements

1. **Local state only for inputs.** Hold the search `query` (a string) and the
   `sort` key (`'name' | 'price'`) in local state. Default sort is by name.
2. **Derive the display list.** Compute `filter → sort` inside a single `useMemo`
   whose dependencies are exactly `products`, `query`, and `sort`. Do **not**
   store the derived array in `useState`, and do **not** sync it with
   `useEffect`.
3. **Filter** is a case-insensitive substring match on `name`; an empty/whitespace
   query matches everything.
4. **Sort** by `name` uses locale compare; by `price` uses ascending numeric
   order. Never mutate the incoming `products` array (copy before sorting).
5. **`onRenderDerivation`** (when provided) is called exactly once each time the
   derivation actually recomputes — i.e. inside the `useMemo` factory. Because the
   result is memoized, a re-render that changes none of the inputs must **not**
   call it.
6. **Rendering**, with these accessible names:
   - a `searchbox` with accessible name `"Search products"` (a controlled input).
   - two buttons, `Sort by name` and `Sort by price`, the active one marked
     `aria-pressed="true"`.
   - a `list` with accessible name `"products"` whose items read `"{name} — {price}"`.
   - when nothing matches (or there are no products), render the text
     `No products match.` instead of the list.

## Edge cases you must handle

- A query that matches nothing → the empty state, not an empty list element.
- An empty `products` prop → the empty state.
- Sorting must not mutate the `products` prop.
- Re-rendering with identical props must not recompute the derivation.
- After the `products` prop changes, the rendered list reflects it on the same
  render (never a stale frame).

## Constraints

- React 19. The derived list lives in `useMemo`, not in state.
- No `useEffect` to keep derived data in sync — that's the anti-pattern under
  test.

## Example

```tsx
<ProductList products={[
  { id: '1', name: 'Cherry', price: 5 },
  { id: '2', name: 'Apple', price: 3 },
]} />
// default: sorted by name → Apple, Cherry
// type "ch" → Cherry only; click "Sort by price" → Apple(3), Cherry(5)
```

## What a strong answer looks like

- One `useMemo` doing `filter → sort`, with a dependency array of exactly its
  inputs — no derived state, no sync effect.
- A copy (`[...filtered]`) before `sort`, because `Array.prototype.sort` mutates
  and the props array is not yours to touch.
- Controlled inputs (`value` + `onChange`) driving local state; the render stays
  a pure function of `(props, state)`.
- Understands *why* the anti-pattern is wrong: two sources of truth drift, cost an
  extra render, and are briefly stale after a props change.
- The empty state is a real branch, not a `list` with zero children.

## Run

- `pnpm vitest run packages/06-react/exercises/mid/07-derived-state` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/07-derived-state` verifies the reference.
