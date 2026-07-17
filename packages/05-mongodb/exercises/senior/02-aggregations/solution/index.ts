import type { Collection, Db, Document } from 'mongodb'

export type OrderStatus = 'paid' | 'pending' | 'cancelled'

export interface OrderItem {
  sku: string
  category: string
  qty: number
  unitPriceCents: number
}

export interface OrderDoc {
  _id: string
  customerId: string
  status: OrderStatus
  items: OrderItem[]
  placedAt: Date
}

export interface CustomerDoc {
  _id: string
  name: string
}

export interface MonthlyRevenue {
  /** 'YYYY-MM' */
  month: string
  revenueCents: number
  orderCount: number
}

export interface TopCustomer {
  customerId: string
  name: string
  totalSpentCents: number
  orders: number
}

export interface CategoryStats {
  category: string
  totalQty: number
  revenueCents: number
  /** Average per-order revenue for this category, rounded to an integer. */
  avgOrderValueCents: number
}

export interface OrderFacets {
  byStatus: Array<{ _id: OrderStatus; count: number }>
  priceBuckets: Array<{ _id: number | 'huge'; count: number }>
  recentOrders: Array<{ _id: string; placedAt: Date; totalCents: number }>
}

/** Line-item revenue, usable after $unwind. */
const LINE_REVENUE = { $multiply: ['$items.qty', '$items.unitPriceCents'] }

/** Whole-order total, usable on un-unwound documents (inside $facet). */
const ORDER_TOTAL = {
  $sum: {
    $map: {
      input: '$items',
      as: 'item',
      in: { $multiply: ['$$item.qty', '$$item.unitPriceCents'] },
    },
  },
}

/**
 * Paid revenue per calendar month, sorted chronologically.
 * One aggregation pipeline; months without paid orders are absent.
 */
export async function revenueByMonth(orders: Collection<OrderDoc>): Promise<MonthlyRevenue[]> {
  return orders
    .aggregate<MonthlyRevenue>([
      { $match: { status: 'paid' } },
      { $unwind: '$items' },
      // First $group rebuilds per-order totals — grouping straight by month
      // would make orderCount count line items, not orders.
      {
        $group: {
          _id: '$_id',
          month: { $first: { $dateToString: { format: '%Y-%m', date: '$placedAt' } } },
          totalCents: { $sum: LINE_REVENUE },
        },
      },
      {
        $group: {
          _id: '$month',
          revenueCents: { $sum: '$totalCents' },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, month: '$_id', revenueCents: 1, orderCount: 1 } },
    ])
    .toArray()
}

/**
 * The `limit` biggest spenders (paid orders only), names joined from `customers`,
 * sorted by totalSpentCents desc, tie-broken by customerId asc.
 */
export async function topCustomers(db: Db, limit: number): Promise<TopCustomer[]> {
  return db
    .collection<OrderDoc>('orders')
    .aggregate<TopCustomer>([
      { $match: { status: 'paid' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$_id',
          customerId: { $first: '$customerId' },
          totalCents: { $sum: LINE_REVENUE },
        },
      },
      {
        $group: {
          _id: '$customerId',
          totalSpentCents: { $sum: '$totalCents' },
          orders: { $sum: 1 },
        },
      },
      // Tie-break on _id (the customerId) keeps equal spenders in a stable order.
      { $sort: { totalSpentCents: -1, _id: 1 } },
      // Limit BEFORE the $lookup: join `limit` rows, not every customer.
      { $limit: limit },
      { $lookup: { from: 'customers', localField: '_id', foreignField: '_id', as: 'customer' } },
      { $unwind: '$customer' },
      {
        $project: {
          _id: 0,
          customerId: '$_id',
          name: '$customer.name',
          totalSpentCents: 1,
          orders: 1,
        },
      },
    ])
    .toArray()
}

/**
 * Per-category quantity, revenue, and rounded average per-order value
 * (paid orders only), sorted by category.
 */
export async function categoryStats(orders: Collection<OrderDoc>): Promise<CategoryStats[]> {
  return orders
    .aggregate<CategoryStats>([
      { $match: { status: 'paid' } },
      { $unwind: '$items' },
      // Per (order, category) first: $avg must average per-order revenue,
      // not per-line-item revenue.
      {
        $group: {
          _id: { orderId: '$_id', category: '$items.category' },
          qty: { $sum: '$items.qty' },
          revenue: { $sum: LINE_REVENUE },
        },
      },
      {
        $group: {
          _id: '$_id.category',
          totalQty: { $sum: '$qty' },
          revenueCents: { $sum: '$revenue' },
          avgOrderValueCents: { $avg: '$revenue' },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          category: '$_id',
          totalQty: 1,
          revenueCents: 1,
          avgOrderValueCents: { $round: ['$avgOrderValueCents', 0] },
        },
      },
    ])
    .toArray()
}

/**
 * One $facet pipeline over ALL orders: counts by status, $bucket on order total
 * (boundaries [0, 5000, 20000, 100000], default 'huge'), and the 5 newest orders.
 */
export async function orderFacets(orders: Collection<OrderDoc>): Promise<OrderFacets> {
  const [facets] = await orders
    .aggregate<OrderFacets>([
      {
        $facet: {
          byStatus: [
            { $group: { _id: '$status', count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
          ] as Document[],
          priceBuckets: [
            { $addFields: { totalCents: ORDER_TOTAL } },
            {
              $bucket: {
                groupBy: '$totalCents',
                boundaries: [0, 5000, 20000, 100000],
                default: 'huge',
                output: { count: { $sum: 1 } },
              },
            },
          ] as Document[],
          recentOrders: [
            { $sort: { placedAt: -1 } },
            { $limit: 5 },
            { $project: { _id: 1, placedAt: 1, totalCents: ORDER_TOTAL } },
          ] as Document[],
        },
      },
    ])
    .toArray()

  // $facet emits exactly one document even for an empty collection.
  if (!facets) throw new Error('$facet returned no document')
  return facets
}
