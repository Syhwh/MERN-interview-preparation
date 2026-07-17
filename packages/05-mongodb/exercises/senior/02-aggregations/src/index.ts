import type { Collection, Db } from 'mongodb'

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

/**
 * Paid revenue per calendar month, sorted chronologically.
 * One aggregation pipeline; months without paid orders are absent.
 */
export async function revenueByMonth(orders: Collection<OrderDoc>): Promise<MonthlyRevenue[]> {
  throw new Error('Not implemented')
}

/**
 * The `limit` biggest spenders (paid orders only), names joined from `customers`,
 * sorted by totalSpentCents desc, tie-broken by customerId asc.
 */
export async function topCustomers(db: Db, limit: number): Promise<TopCustomer[]> {
  throw new Error('Not implemented')
}

/**
 * Per-category quantity, revenue, and rounded average per-order value
 * (paid orders only), sorted by category.
 */
export async function categoryStats(orders: Collection<OrderDoc>): Promise<CategoryStats[]> {
  throw new Error('Not implemented')
}

/**
 * One $facet pipeline over ALL orders: counts by status, $bucket on order total
 * (boundaries [0, 5000, 20000, 100000], default 'huge'), and the 5 newest orders.
 */
export async function orderFacets(orders: Collection<OrderDoc>): Promise<OrderFacets> {
  throw new Error('Not implemented')
}
