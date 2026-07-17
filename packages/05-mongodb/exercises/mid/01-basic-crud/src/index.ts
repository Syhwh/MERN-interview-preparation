import type { Db } from 'mongodb'

/** Input accepted by `insertItem`. `createdAt` is repo-assigned, never caller-supplied. */
export interface ItemInput {
  name: string
  price: number
  tags: string[]
}

/** The public shape of an item — note `id: string`, never an ObjectId. */
export interface Item extends ItemInput {
  id: string
  createdAt: Date
}

/** A partial update. Only the fields present are written; `createdAt`/`id` are never patchable. */
export type ItemPatch = Partial<ItemInput>

/**
 * Inserts an item into the `items` collection, stamping a repo-assigned `createdAt`.
 * Returns the stored item with a string `id` — an ObjectId must never leak out.
 */
export function insertItem(db: Db, input: ItemInput): Promise<Item> {
  throw new Error('Not implemented')
}

/**
 * Looks an item up by its string id. An invalid ObjectId string is a lookup miss
 * (`null`) — it must never throw.
 */
export function findItemById(db: Db, id: string): Promise<Item | null> {
  throw new Error('Not implemented')
}

/** Returns every item in the collection as `Item[]` (no ObjectId, no `_id`). */
export function findAllItems(db: Db): Promise<Item[]> {
  throw new Error('Not implemented')
}

/**
 * `$set`s only the fields present in `patch` and returns the updated item
 * (`returnDocument: 'after'`), or `null` when the id is missing or invalid.
 */
export function updateItem(db: Db, id: string, patch: ItemPatch): Promise<Item | null> {
  throw new Error('Not implemented')
}

/** Deletes the item; returns `true` if a document was removed, `false` otherwise. */
export function deleteItem(db: Db, id: string): Promise<boolean> {
  throw new Error('Not implemented')
}
