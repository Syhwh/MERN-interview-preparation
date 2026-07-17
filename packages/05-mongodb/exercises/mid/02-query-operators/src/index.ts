import type { Collection } from 'mongodb'

/** The stored product document. */
export interface Product {
  _id: number
  name: string
  price: number
  tags: string[]
  onSale: boolean
  premium: boolean
}

export interface QueryProductsOptions {
  /** Field to sort by with a direction: 1 ascending, -1 descending. */
  sort?: { field: keyof Product; direction: 1 | -1 }
  limit?: number
  skip?: number
}

/**
 * Products whose `price` is between `min` and `max` inclusive (`$gte` / `$lte`).
 * Results are sorted by ascending `_id` for determinism.
 */
export function findInPriceRange(
  coll: Collection<Product>,
  min: number,
  max: number,
): Promise<Product[]> {
  throw new Error('Not implemented')
}

/**
 * Products carrying at least one of the given `tags` (`$in` over the `tags` array).
 * An empty `tags` array matches nothing. Sorted by ascending `_id`.
 */
export function findByTags(coll: Collection<Product>, tags: string[]): Promise<Product[]> {
  throw new Error('Not implemented')
}

/**
 * Case-insensitive substring match on `name` (`$regex`). The term is treated as a
 * literal — regex metacharacters in it must be escaped, not interpreted. Sorted by
 * ascending `_id`.
 */
export function searchByName(coll: Collection<Product>, term: string): Promise<Product[]> {
  throw new Error('Not implemented')
}

/** Products that are either `onSale` or `premium` (`$or`). Sorted by ascending `_id`. */
export function findOnSaleOrPremium(coll: Collection<Product>): Promise<Product[]> {
  throw new Error('Not implemented')
}

/**
 * A general query surface: fetch all products, optionally sorted, then paginated with
 * `skip` and `limit` (skip is applied before limit).
 */
export function queryProducts(
  coll: Collection<Product>,
  options?: QueryProductsOptions,
): Promise<Product[]> {
  throw new Error('Not implemented')
}
