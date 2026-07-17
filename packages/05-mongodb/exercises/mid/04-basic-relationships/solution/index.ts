import type { Db, Document } from 'mongodb'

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

export async function ordersWithCustomer(db: Db): Promise<OrderWithCustomer[]> {
  const pipeline: Document[] = [
    {
      $lookup: {
        from: 'customers',
        localField: 'customerId',
        foreignField: '_id',
        as: 'customer',
      },
    },
    // Plain $unwind (no preserveNullAndEmptyArrays) drops orders whose customer array is
    // empty — i.e. an orphaned customerId — giving inner-join semantics.
    { $unwind: '$customer' },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        orderId: '$_id',
        amount: 1,
        customerName: '$customer.name',
      },
    },
  ]
  return db.collection<Order>('orders').aggregate<OrderWithCustomer>(pipeline).toArray()
}

export async function joinManually(db: Db): Promise<OrderWithCustomer[]> {
  const [orders, customers] = await Promise.all([
    db.collection<Order>('orders').find().sort({ _id: 1 }).toArray(),
    db.collection<Customer>('customers').find().toArray(),
  ])

  // Index customers by _id so the join is O(orders), not O(orders × customers).
  const byId = new Map(customers.map((c) => [c._id, c]))

  const rows: OrderWithCustomer[] = []
  for (const order of orders) {
    const customer = byId.get(order.customerId)
    // Drop orphans to match ordersWithCustomer's inner-join semantics.
    if (!customer) continue
    rows.push({ orderId: order._id, amount: order.amount, customerName: customer.name })
  }
  return rows
}
