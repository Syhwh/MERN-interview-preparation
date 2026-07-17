import type { Collection } from 'mongodb'

/** The stored order document. */
export interface Order {
  _id: number
  category: string
  amount: number
  status: 'paid' | 'pending' | 'cancelled'
  createdAt: Date
}

/** One row of the per-category rollup. */
export interface CategoryTotals {
  category: string
  count: number
  total: number
  avg: number
}

/** One row of the monthly revenue rollup. */
export interface MonthlyRevenue {
  /** Calendar month as 'YYYY-MM' (UTC). */
  month: string
  total: number
}

/**
 * Rolls up **paid** orders by category into `{ category, count, total, avg }`, sorted by
 * `total` descending (ties broken by `category` ascending). Categories with no paid
 * orders do not appear. A single aggregation pipeline: `$match` → `$group` → `$sort`.
 */
export function totalsByCategory(coll: Collection<Order>): Promise<CategoryTotals[]> {
  throw new Error('Not implemented')
}

/**
 * Sums **paid** order amounts per calendar month (UTC) into `{ month: 'YYYY-MM', total }`,
 * sorted by `month` ascending. Uses `$dateToString` to bucket by month.
 */
export function monthlyRevenue(coll: Collection<Order>): Promise<MonthlyRevenue[]> {
  throw new Error('Not implemented')
}
