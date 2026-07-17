import type { Collection, Filter, Sort } from 'mongodb'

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

/** Escape regex metacharacters so a search term matches literally, never as a pattern. */
function escapeRegex(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export async function findInPriceRange(
  coll: Collection<Product>,
  min: number,
  max: number,
): Promise<Product[]> {
  return coll
    .find({ price: { $gte: min, $lte: max } })
    .sort({ _id: 1 })
    .toArray()
}

export async function findByTags(
  coll: Collection<Product>,
  tags: string[],
): Promise<Product[]> {
  // $in over an array field matches when any element overlaps the given list.
  // An empty list matches nothing, which is exactly $in's semantics — no special-casing.
  return coll
    .find({ tags: { $in: tags } })
    .sort({ _id: 1 })
    .toArray()
}

export async function searchByName(
  coll: Collection<Product>,
  term: string,
): Promise<Product[]> {
  const filter: Filter<Product> = {
    name: { $regex: escapeRegex(term), $options: 'i' },
  }
  return coll.find(filter).sort({ _id: 1 }).toArray()
}

export async function findOnSaleOrPremium(
  coll: Collection<Product>,
): Promise<Product[]> {
  return coll
    .find({ $or: [{ onSale: true }, { premium: true }] })
    .sort({ _id: 1 })
    .toArray()
}

export async function queryProducts(
  coll: Collection<Product>,
  options: QueryProductsOptions = {},
): Promise<Product[]> {
  const { sort, limit, skip } = options

  let cursor = coll.find()
  if (sort) {
    const spec: Sort = { [sort.field]: sort.direction }
    cursor = cursor.sort(spec)
  }
  if (skip !== undefined) cursor = cursor.skip(skip)
  if (limit !== undefined) cursor = cursor.limit(limit)

  return cursor.toArray()
}
