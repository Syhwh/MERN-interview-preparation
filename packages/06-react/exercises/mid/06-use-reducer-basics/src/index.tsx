import type { ReactNode } from 'react'

/** A product that can be added to the cart. */
export interface Product {
  id: string
  name: string
  /** Unit price in whole currency units (e.g. dollars). */
  price: number
}

/** A line in the cart: a product plus its quantity. */
export interface CartItem extends Product {
  qty: number
}

export interface CartState {
  items: CartItem[]
}

/**
 * Actions the cart reducer understands. A discriminated union on `type`.
 * - `add`     — add a product; merges quantity when the id is already present.
 * - `remove`  — drop a line entirely by id.
 * - `updateQty` — set an exact quantity; a quantity <= 0 removes the line.
 * - `clear`   — empty the cart.
 */
export type CartAction =
  | { type: 'add'; product: Product; qty?: number }
  | { type: 'remove'; id: string }
  | { type: 'updateQty'; id: string; qty: number }
  | { type: 'clear' }

export interface UseCartResult {
  items: CartItem[]
  /** Sum of every line's quantity. */
  totalItems: number
  /** Sum of price * qty across every line. */
  totalPrice: number
  add: (product: Product, qty?: number) => void
  remove: (id: string) => void
  updateQty: (id: string, qty: number) => void
  clear: () => void
}

/**
 * Pure cart reducer. Exported for direct unit testing. Never mutates `state`.
 * See README.md for the full transition contract.
 */
export function cartReducer(_state: CartState, _action: CartAction): CartState {
  throw new Error('Not implemented')
}

/**
 * A cart built on `useReducer`. Returns the current lines, derived totals, and
 * stable action dispatchers.
 */
export function useCart(_initialItems?: CartItem[]): UseCartResult {
  throw new Error('Not implemented')
}

export interface CartProps {
  /** Products the user can add to the cart. */
  catalog: Product[]
}

/**
 * A cart UI driven by `useCart`: an "Add" button per catalog product, the
 * current lines with quantity steppers and a remove button, live totals, and a
 * clear button. See README.md for the exact accessible names the tests use.
 */
export function Cart(_props: CartProps): ReactNode {
  throw new Error('Not implemented')
}
