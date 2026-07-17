import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProductList, type Product } from '../src/index.js'

afterEach(cleanup)

const products: Product[] = [
  { id: '1', name: 'Cherry', price: 5 },
  { id: '2', name: 'Apple', price: 3 },
  { id: '3', name: 'Banana', price: 1 },
  { id: '4', name: 'Apricot', price: 4 },
]

function names(): string[] {
  return within(screen.getByRole('list', { name: 'products' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent?.split(' — ')[0] ?? '')
}

describe('normal cases', () => {
  it('renders every product, sorted by name by default', () => {
    render(<ProductList products={products} />)
    expect(names()).toEqual(['Apple', 'Apricot', 'Banana', 'Cherry'])
  })

  it('filters by the search query (case-insensitive substring)', async () => {
    const user = userEvent.setup()
    render(<ProductList products={products} />)

    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'ap')
    // "Apple" and "Apricot" match "ap"; sorted by name.
    expect(names()).toEqual(['Apple', 'Apricot'])
  })

  it('reorders when sorting by price', async () => {
    const user = userEvent.setup()
    render(<ProductList products={products} />)

    await user.click(screen.getByRole('button', { name: 'Sort by price' }))
    expect(names()).toEqual(['Banana', 'Apple', 'Apricot', 'Cherry'])
  })

  it('combines filter and sort', async () => {
    const user = userEvent.setup()
    render(<ProductList products={products} />)

    await user.click(screen.getByRole('button', { name: 'Sort by price' }))
    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'a')
    // Apple(3), Apricot(4), Banana(1) contain "a"; sorted by price.
    expect(names()).toEqual(['Banana', 'Apple', 'Apricot'])
  })

  it('reflects new products immediately after a props change (never stale)', () => {
    const { rerender } = render(<ProductList products={[products[1]!]} />)
    expect(names()).toEqual(['Apple'])

    rerender(<ProductList products={products} />)
    expect(names()).toEqual(['Apple', 'Apricot', 'Banana', 'Cherry'])
  })
})

describe('edge cases', () => {
  it('recomputes the derivation only when its inputs change', async () => {
    const spy = vi.fn()
    const user = userEvent.setup()
    const { rerender } = render(
      <ProductList products={products} onRenderDerivation={spy} />,
    )
    expect(spy).toHaveBeenCalledTimes(1)

    // Re-render with identical props → memo cache hit, no recompute.
    rerender(<ProductList products={products} onRenderDerivation={spy} />)
    expect(spy).toHaveBeenCalledTimes(1)

    // A new products array is a real input change → one recompute.
    rerender(
      <ProductList
        products={[...products, { id: '5', name: 'Date', price: 2 }]}
        onRenderDerivation={spy}
      />,
    )
    expect(spy).toHaveBeenCalledTimes(2)

    // Changing the query is a real input change → one more recompute.
    await user.type(
      screen.getByRole('searchbox', { name: 'Search products' }),
      'a',
    )
    expect(spy).toHaveBeenCalledTimes(3)
  })

  it('shows an empty state when nothing matches', async () => {
    const user = userEvent.setup()
    render(<ProductList products={products} />)

    await user.type(
      screen.getByRole('searchbox', { name: 'Search products' }),
      'zzz',
    )
    expect(screen.queryByRole('list', { name: 'products' })).not.toBeInTheDocument()
    expect(screen.getByText('No products match.')).toBeInTheDocument()
  })

  it('renders an empty state for an empty products prop', () => {
    render(<ProductList products={[]} />)
    expect(screen.queryByRole('list', { name: 'products' })).not.toBeInTheDocument()
    expect(screen.getByText('No products match.')).toBeInTheDocument()
  })

  it('does not mutate the products prop when sorting', async () => {
    const input: Product[] = [
      { id: '1', name: 'Cherry', price: 5 },
      { id: '2', name: 'Apple', price: 3 },
    ]
    const snapshot = structuredClone(input)
    const user = userEvent.setup()
    render(<ProductList products={input} />)

    await user.click(screen.getByRole('button', { name: 'Sort by price' }))
    expect(input).toEqual(snapshot)
  })

  it('marks the active sort button with aria-pressed', async () => {
    const user = userEvent.setup()
    render(<ProductList products={products} />)

    expect(screen.getByRole('button', { name: 'Sort by name' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(screen.getByRole('button', { name: 'Sort by price' }))
    expect(screen.getByRole('button', { name: 'Sort by price' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Sort by name' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })
})
