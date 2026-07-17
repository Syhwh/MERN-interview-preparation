import type { Collection, ObjectId } from 'mongodb'

export interface EventDoc {
  _id: ObjectId
  userId: string
  type: string
  createdAt: Date
  payload: { size: number }
}

/**
 * Two indexes, each earning its keep:
 *   - {userId, type, createdAt:-1} follows ESR: equality (userId, type), then the
 *     sort/range field (createdAt). It serves findUserEventsPage without a blocking
 *     sort, and its userId prefix serves latestEventPerUser.
 *   - {type} covers countEventsByType: a count needs only the key, never the document.
 */
export async function ensureEventIndexes(collection: Collection<EventDoc>): Promise<void> {
  await collection.createIndexes([
    { key: { userId: 1, type: 1, createdAt: -1 }, name: 'user_type_time' },
    { key: { type: 1 }, name: 'type_only' },
  ])
}

/**
 * Events for one userId + type with createdAt < before, newest first, capped at limit.
 * Equality on (userId, type) + descending createdAt matches the compound index exactly,
 * so the index supplies both the filter and the sort order — no in-memory SORT stage.
 */
export async function findUserEventsPage(
  collection: Collection<EventDoc>,
  userId: string,
  type: string,
  before: Date,
  limit: number,
): Promise<EventDoc[]> {
  return collection
    .find({ userId, type, createdAt: { $lt: before } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray()
}

/**
 * Count of events of a given type. `$match` + `$count` over the {type} index resolves
 * to a COUNT_SCAN: the answer comes from index keys alone, examining zero documents.
 */
export async function countEventsByType(
  collection: Collection<EventDoc>,
  type: string,
): Promise<number> {
  const [row] = await collection
    .aggregate<{ n: number }>([{ $match: { type } }, { $count: 'n' }])
    .toArray()
  return row?.n ?? 0
}

/**
 * The single newest event for each requested userId. The userId $in match rides the
 * compound index's prefix; `$top` picks each group's newest by createdAt without a
 * separate blocking sort. UserIds with no events are naturally omitted.
 */
export async function latestEventPerUser(
  collection: Collection<EventDoc>,
  userIds: string[],
): Promise<EventDoc[]> {
  const rows = await collection
    .aggregate<{ _id: string; doc: EventDoc }>([
      { $match: { userId: { $in: userIds } } },
      { $group: { _id: '$userId', doc: { $top: { sortBy: { createdAt: -1 }, output: '$$ROOT' } } } },
      { $sort: { _id: 1 } },
    ])
    .toArray()
  return rows.map((row) => row.doc)
}
