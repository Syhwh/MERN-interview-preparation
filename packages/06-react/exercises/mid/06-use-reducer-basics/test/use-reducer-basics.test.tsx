import { cleanup, render, renderHook, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import {
  Cart,
  cartReducer,
  useCart,
  type CartItem,
  type CartState,
  type Product,
} from '../src/index.js'

afterEach(cleanup)

const apple: Product = { id: 'a', name: 'Apple', price: 2 }
const bread: Product = { id: 'b', name: 'Bread', price: 3 }

function stateWith(...items: CartItem[]): CartState {
  return { items }
}

describe('normal cases', () => {
  it('add inserts a new line with default qty 1', () => {
    const next = cartReducer(stateWith(), { type: 'add', product: apple })
    expect(next.items).toEqual([{ ...apple, qty: 1 }])
  })

  it('add merges quantity for an id already in the cart', () => {
    const start = stateWith({ ...apple, qty: 1 })
    const next = cartReducer(start, { type: 'add', product: apple, qty: 2 })
    expect(next.items).toEqual([{ ...apple, qty: 3 }])
    expect(next.items).toHaveLength(1)
  })

  it('remove drops the matching line', () => {
    const start = stateWith({ ...apple, qty: 1 }, { ...bread, qty: 2 })
    const next = cartReducer(start, { type: 'remove', id: 'a' })
    expect(next.items).toEqual([{ ...bread, qty: 2 }])
  })

  it('updateQty sets an exact quantity', () => {
    const start = stateWith({ ...apple, qty: 1 })
    const next = cartReducer(start, { type: 'updateQty', id: 'a', qty: 5 })
    expect(next.items).toEqual([{ ...apple, qty: 5 }])
  })

  it('clear empties the cart', () => {
    const start = stateWith({ ...apple, qty: 1 }, { ...bread, qty: 2 })
    expect(cartReducer(start, { type: 'clear' }).items).toEqual([])
  })

  it('useCart derives totalItems and totalPrice', () => {
    const { result } = renderHook(() => useCart())

    act(() => result.current.add(apple, 2))
    act(() => result.current.add(bread, 1))

    expect(result.current.totalItems).toBe(3)
    expect(result.current.totalPrice).toBe(2 * 2 + 3 * 1)
  })

  it('Cart adds a product on click and shows totals', async () => {
    const user = userEvent.setup()
    render(<Cart catalog={[apple, bread]} />)

    await user.click(screen.getByRole('button', { name: 'Add Apple' }))
    await user.click(screen.getByRole('button', { name: 'Add Apple' }))

    const cart = screen.getByRole('list', { name: 'cart' })
    expect(cart).toHaveTextContent('Apple x 2')
    expect(screen.getByText('Total items: 2')).toBeInTheDocument()
    expect(screen.getByText('Total price: 4')).toBeInTheDocument()
  })

  it('Cart increments, decrements, removes, and clears', async () => {
    const user = userEvent.setup()
    render(<Cart catalog={[apple, bread]} />)

    await user.click(screen.getByRole('button', { name: 'Add Apple' }))
    await user.click(screen.getByRole('button', { name: 'Increase Apple' }))
    expect(screen.getByRole('list', { name: 'cart' })).toHaveTextContent(
      'Apple x 2',
    )

    await user.click(screen.getByRole('button', { name: 'Decrease Apple' }))
    expect(screen.getByRole('list', { name: 'cart' })).toHaveTextContent(
      'Apple x 1',
    )

    await user.click(screen.getByRole('button', { name: 'Add Bread' }))
    await user.click(screen.getByRole('button', { name: 'Remove Apple' }))
    const cart = screen.getByRole('list', { name: 'cart' })
    expect(cart).not.toHaveTextContent('Apple')
    expect(cart).toHaveTextContent('Bread x 1')

    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.getByText('Total items: 0')).toBeInTheDocument()
  })
})

describe('edge cases', () => {
  it('add with qty <= 0 is a no-op (same state reference)', () => {
    const start = stateWith({ ...apple, qty: 1 })
    expect(cartReducer(start, { type: 'add', product: bread, qty: 0 })).toBe(
      start,
    )
    expect(cartReducer(start, { type: 'add', product: bread, qty: -3 })).toBe(
      start,
    )
  })

  it('updateQty to 0 or below removes the line', () => {
    const start = stateWith({ ...apple, qty: 4 }, { ...bread, qty: 1 })
    expect(cartReducer(start, { type: 'updateQty', id: 'a', qty: 0 }).items).toEqual(
      [{ ...bread, qty: 1 }],
    )
    expect(
      cartReducer(start, { type: 'updateQty', id: 'a', qty: -2 }).items,
    ).toEqual([{ ...bread, qty: 1 }])
  })

  it('does not mutate the input state', () => {
    const start = stateWith({ ...apple, qty: 1 })
    const snapshot = structuredClone(start)
    cartReducer(start, { type: 'add', product: apple, qty: 1 })
    cartReducer(start, { type: 'remove', id: 'a' })
    cartReducer(start, { type: 'updateQty', id: 'a', qty: 9 })
    cartReducer(start, { type: 'clear' })
    expect(start).toEqual(snapshot)
  })

  it('remove of a missing id leaves the cart unchanged', () => {
    const start = stateWith({ ...apple, qty: 1 })
    expect(cartReducer(start, { type: 'remove', id: 'zzz' }).items).toEqual([
      { ...apple, qty: 1 },
    ])
  })

  it('decrementing the last unit via the UI removes the line', async () => {
    const user = userEvent.setup()
    render(<Cart catalog={[apple]} />)

    await user.click(screen.getByRole('button', { name: 'Add Apple' }))
    await user.click(screen.getByRole('button', { name: 'Decrease Apple' }))

    expect(screen.getByRole('list', { name: 'cart' })).not.toHaveTextContent(
      'Apple',
    )
    expect(screen.getByText('Total items: 0')).toBeInTheDocument()
  })
})
