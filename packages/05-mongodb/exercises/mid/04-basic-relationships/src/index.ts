import type { Db } from 'mongodb'

/** Stored order document. `customerId` references `customers._id`. */
export interface Order {
  _id: number
  customerId: number
  amount: number
}

/** Stored customer document. */
export interface Customer {
  _id: number
  name: string
}

/** One joined row: an order paired with its customer's name. */
export interface OrderWithCustomer {
  orderId: number
  amount: number
  customerName: string
}

/**
 * Joins `orders` to `customers` server-side with a single `$lookup` + `$unwind` +
 * `$project` pipeline, returning `{ orderId, amount, customerName }` sorted by `orderId`.
 *
 * An order whose `customerId` matches no customer is **dropped** (inner-join semantics —
 * plain `$unwind` removes the empty array).
 */
export function ordersWithCustomer(db: Db): Promise<OrderWithCustomer[]> {
  throw new Error('Not implemented')
}

/**
 * The same result as `ordersWithCustomer`, but computed with two separate queries and an
 * in-memory join — for comparison. Orders with no matching customer are dropped, so the
 * two functions agree exactly. Sorted by `orderId`.
 */
export function joinManually(db: Db): Promise<OrderWithCustomer[]> {
  throw new Error('Not implemented')
}
