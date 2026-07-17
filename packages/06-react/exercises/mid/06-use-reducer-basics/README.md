# 06 — Shopping Cart (useReducer basics)

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: useReducer, discriminated-union actions, derived state, custom hooks, immutable updates

## Statement

Cart state has a handful of transitions that must stay consistent — adding the
same product twice should bump a quantity, not create a duplicate line; totals
must always agree with the lines. That's exactly the shape `useReducer` is for:
one pure function owns every transition, and the component just dispatches.

Build a `useCart` hook on top of `useReducer`, backed by a **pure, exported
reducer** so the transitions can be unit-tested without rendering. Then wire a
small `Cart` component to it.

Implement in `src/index.tsx`:

```ts
export function cartReducer(state: CartState, action: CartAction): CartState
export function useCart(initialItems?: CartItem[]): UseCartResult
export function Cart(props: { catalog: Product[] }): ReactNode
```

```ts
interface Product { id: string; name: string; price: number }
interface CartItem extends Product { qty: number }
interface CartState { items: CartItem[] }

type CartAction =
  | { type: 'add'; product: Product; qty?: number }
  | { type: 'remove'; id: string }
  | { type: 'updateQty'; id: string; qty: number }
  | { type: 'clear' }
```

## Requirements

1. **`cartReducer` is pure and immutable.** It never mutates `state` and returns
   a new state object for every change.
2. **`add`** appends a new line with the given `qty` (default `1`). If a line
   with the same `id` already exists, it **merges** by summing the quantity
   rather than duplicating the line.
3. **`remove`** deletes the line whose `id` matches; a non-matching id is a
   no-op.
4. **`updateQty`** sets the exact quantity for a line. A quantity of `0` or less
   **removes** the line.
5. **`clear`** empties the cart.
6. **`useCart`** returns `{ items, totalItems, totalPrice, add, remove,
   updateQty, clear }`. `totalItems` is the sum of quantities; `totalPrice` is
   the sum of `price * qty`. Both are **derived** — never stored as separate
   state. The action dispatchers are stable across renders.
7. **`Cart`** renders, using these exact accessible names:
   - a `list` with accessible name `"catalog"`; each product has a button
     `Add {name}`.
   - a `list` with accessible name `"cart"`; each line shows `"{name} x {qty}"`
     and has buttons `Increase {name}`, `Decrease {name}`, `Remove {name}`.
   - the text `Total items: {n}` and `Total price: {n}`, and a `Clear` button.

## Edge cases you must handle

- `add` with `qty <= 0` is a no-op (return the same state reference).
- `updateQty` to `0` or a negative value removes the line.
- `remove` of an id that isn't present leaves the cart unchanged.
- Decrementing the last unit through the UI removes the line.
- The reducer must not mutate its input state.

## Constraints

- React 19, no external state libraries. Selection/totals come from `useReducer`
  + derivation, not a second `useState`.
- Use a discriminated union for `CartAction` and handle it exhaustively.

## Example

```tsx
const { items, totalPrice, add } = useCart()
add({ id: 'a', name: 'Apple', price: 2 })
add({ id: 'a', name: 'Apple', price: 2 }) // merges → one line, qty 2
// items === [{ id: 'a', name: 'Apple', price: 2, qty: 2 }], totalPrice === 4
```

## What a strong answer looks like

- A pure reducer with a discriminated-union action type and an exhaustiveness
  check (`const _: never = action`) so a new action can't be forgotten.
- Immutable updates throughout (`map`/`filter`/spread) — no `push`, no in-place
  mutation of items.
- Totals **derived** with `useMemo` from the item list, not mirrored into their
  own `useState` (which would drift).
- Stable dispatchers via `useCallback`, so children that take them as props
  don't re-render needlessly.
- The "merge same id" and "updateQty ≤ 0 removes" rules handled in the reducer,
  not smeared across the component.

## Run

- `pnpm vitest run packages/06-react/exercises/mid/06-use-reducer-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/06-use-reducer-basics` verifies the reference.
