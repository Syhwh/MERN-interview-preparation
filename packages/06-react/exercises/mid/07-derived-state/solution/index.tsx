import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export interface Product {
  id: string
  name: string
  price: number
}

export type SortKey = 'name' | 'price'

export interface ProductListProps {
  products: Product[]
  onRenderDerivation?: () => void
}

export function ProductList({
  products,
  onRenderDerivation,
}: ProductListProps): ReactNode {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('name')

  // The single derivation: filter, then sort. Memoized on its real inputs
  // (products, query, sort) so it only reruns when one of them changes — and
  // never stored in state, so it can never go stale relative to props.
  const visible = useMemo(() => {
    onRenderDerivation?.()
    const q = query.trim().toLowerCase()
    const filtered = q
      ? products.filter((p) => p.name.toLowerCase().includes(q))
      : products
    // Copy before sort: never mutate the incoming props array.
    return [...filtered].sort((a, b) =>
      sort === 'name' ? a.name.localeCompare(b.name) : a.price - b.price,
    )
  }, [products, query, sort, onRenderDerivation])

  return (
    <div>
      <input
        type="search"
        aria-label="Search products"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div>
        <button
          type="button"
          aria-pressed={sort === 'name'}
          onClick={() => setSort('name')}
        >
          Sort by name
        </button>
        <button
          type="button"
          aria-pressed={sort === 'price'}
          onClick={() => setSort('price')}
        >
          Sort by price
        </button>
      </div>

      {visible.length === 0 ? (
        <p>No products match.</p>
      ) : (
        <ul aria-label="products">
          {visible.map((p) => (
            <li key={p.id}>
              {p.name} — {p.price}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
