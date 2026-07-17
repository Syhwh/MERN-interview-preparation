import { ObjectId } from 'mongodb'
import type { Collection, Db } from 'mongodb'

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

/** Internal storage shape. Never exported — the ObjectId stops at this file. */
interface ItemDoc {
  _id: ObjectId
  name: string
  price: number
  tags: string[]
  createdAt: Date
}

function items(db: Db): Collection<ItemDoc> {
  return db.collection<ItemDoc>('items')
}

/** Malformed ids become misses, never crashes. */
function parseId(id: string): ObjectId | null {
  return ObjectId.isValid(id) ? new ObjectId(id) : null
}

/** The one place `_id: ObjectId` becomes `id: string`. */
function toItem({ _id, ...rest }: ItemDoc): Item {
  return { id: _id.toHexString(), ...rest }
}

export async function insertItem(db: Db, input: ItemInput): Promise<Item> {
  // Generate _id client-side so the return value needs no follow-up read.
  const doc: ItemDoc = { _id: new ObjectId(), ...input, createdAt: new Date() }
  await items(db).insertOne(doc)
  return toItem(doc)
}

export async function findItemById(db: Db, id: string): Promise<Item | null> {
  const oid = parseId(id)
  if (!oid) return null
  const doc = await items(db).findOne({ _id: oid })
  return doc ? toItem(doc) : null
}

export async function findAllItems(db: Db): Promise<Item[]> {
  const docs = await items(db).find().toArray()
  return docs.map(toItem)
}

export async function updateItem(db: Db, id: string, patch: ItemPatch): Promise<Item | null> {
  const oid = parseId(id)
  if (!oid) return null

  // Build $set from present keys only: an explicit `undefined` in the patch must
  // mean "don't touch", not "write null".
  const fields: ItemPatch = {}
  if (patch.name !== undefined) fields.name = patch.name
  if (patch.price !== undefined) fields.price = patch.price
  if (patch.tags !== undefined) fields.tags = patch.tags

  // An empty $set is a server error — an empty patch is just a read of the current doc.
  if (Object.keys(fields).length === 0) {
    const doc = await items(db).findOne({ _id: oid })
    return doc ? toItem(doc) : null
  }

  const doc = await items(db).findOneAndUpdate(
    { _id: oid },
    { $set: fields },
    { returnDocument: 'after' },
  )
  return doc ? toItem(doc) : null
}

export async function deleteItem(db: Db, id: string): Promise<boolean> {
  const oid = parseId(id)
  if (!oid) return false
  const result = await items(db).deleteOne({ _id: oid })
  return result.deletedCount === 1
}
