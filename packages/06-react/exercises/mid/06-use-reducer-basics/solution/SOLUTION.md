# Solution notes — Shopping Cart (useReducer basics)

## Approach

One pure reducer owns every transition; the hook and component are thin around
it. `cartReducer` switches on the discriminated `action.type`:

- **add** resolves `qty ?? 1`, bails on `qty <= 0` (returning the *same*
  reference so React can skip a render), then either `map`s the existing line to
  a summed quantity or appends a fresh `{ ...product, qty }`.
- **remove** is a `filter` by id.
- **updateQty** funnels `qty <= 0` into the same `filter` as remove; otherwise it
  `map`s the exact quantity in.
- **clear** returns `{ items: [] }`.
- **default** binds `action` to `never` — a compile-time guarantee that every
  variant is handled.

`useCart` wraps the reducer with `useReducer`, derives `totalItems` /
`totalPrice` with `useMemo` over `state.items`, and exposes stable dispatchers
via `useCallback`. `Cart` renders two labelled lists (catalog, cart) and the
totals, dispatching through the hook.

## Key decisions & tradeoffs

- **Exported pure reducer.** The transitions are the interesting logic, and a
  pure `(state, action) => state` function is testable with zero rendering —
  fast, exhaustive, no DOM. The component test then only has to prove the wiring.
- **Totals derived, never stored.** A second `useState` for totals is the classic
  "two sources of truth" bug: any missed update leaves the total stale. Deriving
  on read (`reduce`) means the total is correct by construction. `useMemo` is a
  cheap guard so the reduction only reruns when `items` changes.
- **`qty <= 0` add is a no-op returning the same reference.** Returning `state`
  unchanged lets `useReducer` bail out of the render entirely, and it keeps the
  "you can't add zero of something" rule in one place.
- **`updateQty(id, 0)` removes rather than keeping a zero-qty line.** A line with
  quantity zero is meaningless in a cart; folding it into remove keeps the state
  free of dead lines and the totals honest.
- **Stable dispatchers via `useCallback`.** Consumers can pass `add`/`remove`
  down to memoized children without breaking memoization.

## Complexity

Each transition is O(n) in the number of lines (a single map/filter/find). Totals
are O(n) per recompute, memoized on the item list. Carts are tiny, so this is
comfortably fine; a very large cart would key items in a `Map` for O(1) merges.

## What interviewers probe next

- *"Why a reducer instead of several `useState`s?"* — The transitions are
  interdependent (add-merges, updateQty-removes) and must stay consistent. A
  reducer centralizes them into one pure function you can test and reason about,
  instead of scattering the rules across event handlers.
- *"Where would you handle floating-point price rounding?"* — Prices are best
  kept in integer minor units (cents) to avoid `0.1 + 0.2` drift; format to a
  currency string only at the display edge.
- *"How would you persist the cart?"* — Lift the initial state from
  `localStorage`/server in `useReducer`'s initializer, and subscribe to
  `state.items` with an effect to write back. The reducer stays pure.
- *"What if two tabs mutate the cart?"* — The reducer is local state; cross-tab
  sync needs a storage event listener or a server as the source of truth, at
  which point `value ?? server` controllable patterns apply.
