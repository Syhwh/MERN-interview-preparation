import type { ReactNode } from 'react'

export interface Product {
  id: string
  name: string
  price: number
}

/** Which field the list is ordered by. */
export type SortKey = 'name' | 'price'

export interface ProductListProps {
  products: Product[]
  /**
   * Test probe. Called once each time the filtered+sorted derivation actually
   * recomputes. Production code would omit it; it exists so tests can assert the
   * derivation is memoized (recomputes only when its inputs change). Pass a
   * stable reference.
   */
  onRenderDerivation?: () => void
}

/**
 * Renders `products` filtered by a local text query and ordered by a local sort
 * key. The filtered+sorted array is **derived** from props + local state — never
 * copied into its own state. See README.md for the accessible names.
 */
export function ProductList(_props: ProductListProps): ReactNode {
  throw new Error('Not implemented')
}
