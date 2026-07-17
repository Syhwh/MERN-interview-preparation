import { useCallback, useMemo, useReducer } from 'react'
import type { ReactNode } from 'react'

export interface Product {
  id: string
  name: string
  price: number
}

export interface CartItem extends Product {
  qty: number
}

export interface CartState {
  items: CartItem[]
}

export type CartAction =
  | { type: 'add'; product: Product; qty?: number }
  | { type: 'remove'; id: string }
  | { type: 'updateQty'; id: string; qty: number }
  | { type: 'clear' }

export interface UseCartResult {
  items: CartItem[]
  totalItems: number
  totalPrice: number
  add: (product: Product, qty?: number) => void
  remove: (id: string) => void
  updateQty: (id: string, qty: number) => void
  clear: () => void
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const qty = action.qty ?? 1
      if (qty <= 0) return state
      const existing = state.items.find((it) => it.id === action.product.id)
      if (existing) {
        return {
          items: state.items.map((it) =>
            it.id === action.product.id ? { ...it, qty: it.qty + qty } : it,
          ),
        }
      }
      return { items: [...state.items, { ...action.product, qty }] }
    }
    case 'remove':
      return { items: state.items.filter((it) => it.id !== action.id) }
    case 'updateQty': {
      if (action.qty <= 0) {
        return { items: state.items.filter((it) => it.id !== action.id) }
      }
      return {
        items: state.items.map((it) =>
          it.id === action.id ? { ...it, qty: action.qty } : it,
        ),
      }
    }
    case 'clear':
      return { items: [] }
    default: {
      // Exhaustiveness: adding a new action type without handling it is a
      // compile error here.
      const _exhaustive: never = action
      return state
    }
  }
}

const EMPTY: CartItem[] = []

export function useCart(initialItems: CartItem[] = EMPTY): UseCartResult {
  const [state, dispatch] = useReducer(cartReducer, { items: initialItems })

  // Derived on read from a single source of truth — never mirrored into state.
  const totalItems = useMemo(
    () => state.items.reduce((sum, it) => sum + it.qty, 0),
    [state.items],
  )
  const totalPrice = useMemo(
    () => state.items.reduce((sum, it) => sum + it.qty * it.price, 0),
    [state.items],
  )

  const add = useCallback(
    (product: Product, qty?: number) =>
      dispatch(
        qty === undefined
          ? { type: 'add', product }
          : { type: 'add', product, qty },
      ),
    [],
  )
  const remove = useCallback((id: string) => dispatch({ type: 'remove', id }), [])
  const updateQty = useCallback(
    (id: string, qty: number) => dispatch({ type: 'updateQty', id, qty }),
    [],
  )
  const clear = useCallback(() => dispatch({ type: 'clear' }), [])

  return { items: state.items, totalItems, totalPrice, add, remove, updateQty, clear }
}

export interface CartProps {
  catalog: Product[]
}

export function Cart({ catalog }: CartProps): ReactNode {
  const { items, totalItems, totalPrice, add, remove, updateQty, clear } =
    useCart()

  return (
    <div>
      <ul aria-label="catalog">
        {catalog.map((product) => (
          <li key={product.id}>
            <span>{product.name}</span>
            <button type="button" onClick={() => add(product)}>
              Add {product.name}
            </button>
          </li>
        ))}
      </ul>

      <ul aria-label="cart">
        {items.map((item) => (
          <li key={item.id}>
            <span>
              {item.name} x {item.qty}
            </span>
            <button
              type="button"
              onClick={() => updateQty(item.id, item.qty - 1)}
              aria-label={`Decrease ${item.name}`}
            >
              −
            </button>
            <button
              type="button"
              onClick={() => updateQty(item.id, item.qty + 1)}
              aria-label={`Increase ${item.name}`}
            >
              +
            </button>
            <button
              type="button"
              onClick={() => remove(item.id)}
              aria-label={`Remove ${item.name}`}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <p>Total items: {totalItems}</p>
      <p>Total price: {totalPrice}</p>
      <button type="button" onClick={clear}>
        Clear
      </button>
    </div>
  )
}
