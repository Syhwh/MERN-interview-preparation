import { MongoClient, ObjectId } from 'mongodb'
import type { Collection, Db, Document } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  countEventsByType,
  ensureEventIndexes,
  findUserEventsPage,
  latestEventPerUser,
} from '../src/index.js'
import type { EventDoc } from '../src/index.js'

const TYPES = ['click', 'view', 'buy', 'scroll', 'hover'] as const
const BASE = Date.UTC(2024, 0, 1)
const INTERVAL = 43 * 60 * 1000 // 43 min → 2000 docs span ≈ 59.7 days

/**
 * Deterministic fixture: 2000 events, 200 users, 5 types.
 * - userId = i % 200 (200 distinct, 10 events each)
 * - type   = TYPES[floor(i/200) % 5] — decoupled from userId (gcd(200,5)=5 would
 *   otherwise pin each user to a single type); 2 events per (user, type)
 * - payload.size = i, a stable per-document identity for assertions
 * A user's newest event is its highest i = userId + 1800 (cycle 9, type 'hover').
 */
function makeEvents(): EventDoc[] {
  const events: EventDoc[] = []
  for (let i = 0; i < 2000; i++) {
    events.push({
      _id: new ObjectId(),
      userId: `u${String(i % 200).padStart(3, '0')}`,
      type: TYPES[Math.floor(i / 200) % 5]!,
      createdAt: new Date(BASE + i * INTERVAL),
      payload: { size: i },
    })
  }
  return events
}

// ---- explain() plan helpers --------------------------------------------------

/** executionStats lives at different depths for find vs aggregate explains. */
function execStats(explain: Document): Document {
  const stats = explain.executionStats ?? explain.stages?.[0]?.$cursor?.executionStats
  if (!stats) throw new Error('no executionStats in explain output')
  return stats as Document
}

/** Walk winningPlan/executionStages recursively, collecting every stage name. */
function collectStages(stage: Document | undefined, acc: string[] = []): string[] {
  if (!stage) return acc
  if (typeof stage.stage === 'string') acc.push(stage.stage)
  if (stage.inputStage) collectStages(stage.inputStage as Document, acc)
  if (Array.isArray(stage.inputStages)) {
    for (const s of stage.inputStages) collectStages(s as Document, acc)
  }
  return acc
}

function stagesOf(explain: Document): string[] {
  return collectStages(execStats(explain).executionStages as Document)
}

/** An index scan (IXSCAN or COUNT_SCAN) is present and no collection scan is. */
function planUsesIndex(explain: Document): boolean {
  const stages = stagesOf(explain)
  const scans = stages.some((s) => s === 'IXSCAN' || s === 'COUNT_SCAN')
  return scans && !stages.includes('COLLSCAN')
}

let server: MongoMemoryServer
let client: MongoClient
let db: Db
let events: Collection<EventDoc>

beforeAll(async () => {
  server = await MongoMemoryServer.create()
  client = new MongoClient(server.getUri())
  await client.connect()
  db = client.db('index-exercise')
}, 120_000)

afterAll(async () => {
  await client.close()
  await server.stop()
})

beforeEach(async () => {
  await db.dropDatabase()
  events = db.collection<EventDoc>('events')
  await events.insertMany(makeEvents())
  await ensureEventIndexes(events)
})

describe('indexes-and-explain — normal cases', () => {
  it('findUserEventsPage returns the right events, newest first', async () => {
    // u005 + 'view' (TYPES[1]) exists at cycles 1 and 6 → i = 205 and 1205.
    const before = new Date(BASE + 2000 * INTERVAL)
    const page = await findUserEventsPage(events, 'u005', 'view', before, 20)
    expect(page.map((e) => e.payload.size)).toEqual([1205, 205])
    for (const e of page) {
      expect(e.userId).toBe('u005')
      expect(e.type).toBe('view')
    }
  })

  it('findUserEventsPage honors the createdAt range bound', async () => {
    // Exclude the newer (i=1205) event by cutting the range just below it.
    const before = new Date(BASE + 1205 * INTERVAL)
    const page = await findUserEventsPage(events, 'u005', 'view', before, 20)
    expect(page.map((e) => e.payload.size)).toEqual([205])
  })

  it('countEventsByType returns the exact per-type count', async () => {
    // Each type occupies 2 of 10 cycles → 2 * 200 users = 400 events.
    await expect(countEventsByType(events, 'click')).resolves.toBe(400)
    await expect(countEventsByType(events, 'hover')).resolves.toBe(400)
    await expect(countEventsByType(events, 'nonexistent')).resolves.toBe(0)
  })

  it('latestEventPerUser returns each user’s newest event', async () => {
    const result = await latestEventPerUser(events, ['u000', 'u017', 'u199'])
    // Newest per user is i = userId + 1800.
    expect(result.map((e) => e.payload.size)).toEqual([1800, 1817, 1999])
    expect(result.map((e) => e.userId)).toEqual(['u000', 'u017', 'u199'])
    // The newest event is always the cycle-9 one, type 'hover'.
    expect(result.every((e) => e.type === 'hover')).toBe(true)
  })
})

describe('indexes-and-explain — plan assertions (the point of the exercise)', () => {
  it('the page query is index-served with no in-memory SORT', async () => {
    const limit = 20
    const explain = await events
      .find({ userId: 'u005', type: 'view', createdAt: { $lt: new Date(BASE + 2000 * INTERVAL) } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .explain('executionStats')

    expect(planUsesIndex(explain)).toBe(true)
    // The compound index supplies the order — a blocking SORT would be a bug.
    expect(stagesOf(explain)).not.toContain('SORT')
    // Tight bound: no collection scan could satisfy this (COLLSCAN would examine ~2000).
    expect(execStats(explain).totalDocsExamined).toBeLessThanOrEqual(limit * 2)
  })

  it('the page query with a small limit examines at most limit*2 documents', async () => {
    const limit = 1
    const explain = await events
      .find({ userId: 'u005', type: 'view', createdAt: { $lt: new Date(BASE + 2000 * INTERVAL) } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .explain('executionStats')

    expect(planUsesIndex(explain)).toBe(true)
    expect(execStats(explain).totalDocsExamined).toBeLessThanOrEqual(limit * 2)
    expect(execStats(explain).nReturned).toBe(1)
  })

  it('countEventsByType is a covered query — zero documents examined', async () => {
    const explain = await events
      .aggregate([{ $match: { type: 'click' } }, { $count: 'n' }])
      .explain('executionStats')

    expect(planUsesIndex(explain)).toBe(true)
    expect(stagesOf(explain)).toContain('COUNT_SCAN')
    expect(execStats(explain).totalDocsExamined).toBe(0)
  })

  it('the latest-per-user query rides the compound index (no COLLSCAN)', async () => {
    const explain = await events
      .aggregate([
        { $match: { userId: { $in: ['u000', 'u017', 'u199'] } } },
        { $group: { _id: '$userId', doc: { $top: { sortBy: { createdAt: -1 }, output: '$$ROOT' } } } },
      ])
      .explain('executionStats')

    expect(planUsesIndex(explain)).toBe(true)
  })

  it('NEGATIVE CONTROL: the same page query on an unindexed clone is a COLLSCAN', async () => {
    const clone = db.collection<EventDoc>('events_unindexed')
    await clone.insertMany(makeEvents())
    // No ensureEventIndexes on the clone.

    const explain = await clone
      .find({ userId: 'u005', type: 'view', createdAt: { $lt: new Date(BASE + 2000 * INTERVAL) } })
      .sort({ createdAt: -1 })
      .limit(20)
      .explain('executionStats')

    expect(stagesOf(explain)).toContain('COLLSCAN')
    expect(planUsesIndex(explain)).toBe(false)
    // Proof the bound in the indexed test is meaningful: a scan examines everything.
    expect(execStats(explain).totalDocsExamined).toBeGreaterThan(1000)
  })
})
