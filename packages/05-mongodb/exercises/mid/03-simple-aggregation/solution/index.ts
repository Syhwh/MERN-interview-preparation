import type { Collection, Document } from 'mongodb'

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

export async function totalsByCategory(coll: Collection<Order>): Promise<CategoryTotals[]> {
  const pipeline: Document[] = [
    { $match: { status: 'paid' } },
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        total: { $sum: '$amount' },
        avg: { $avg: '$amount' },
      },
    },
    // Deterministic: total desc, then category asc for equal totals.
    { $sort: { total: -1, _id: 1 } },
    {
      $project: {
        _id: 0,
        category: '$_id',
        count: 1,
        total: 1,
        avg: 1,
      },
    },
  ]
  return coll.aggregate<CategoryTotals>(pipeline).toArray()
}

export async function monthlyRevenue(coll: Collection<Order>): Promise<MonthlyRevenue[]> {
  const pipeline: Document[] = [
    { $match: { status: 'paid' } },
    {
      $group: {
        // Bucket by calendar month in UTC so the boundary is stable across environments.
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, month: '$_id', total: 1 } },
  ]
  return coll.aggregate<MonthlyRevenue>(pipeline).toArray()
}
