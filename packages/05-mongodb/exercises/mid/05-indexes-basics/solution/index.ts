import type { Collection, Document, WithId } from 'mongodb'

/** Stored user document (MongoDB assigns `_id`). */
export interface User {
  email: string
  name: string
}

export async function ensureEmailIndex(coll: Collection<User>): Promise<string> {
  // createIndex is idempotent: calling it again with the same spec+options is a no-op.
  return coll.createIndex({ email: 1 }, { unique: true, name: 'uniq_email' })
}

export async function findByEmail(
  coll: Collection<User>,
  email: string,
): Promise<WithId<User> | null> {
  return coll.findOne({ email })
}

export async function explainEmailQuery(
  coll: Collection<User>,
  email: string,
): Promise<Document> {
  // executionStats mode runs the query and reports the plan the server actually executed.
  return coll.find({ email }).explain('executionStats')
}

/** Recursively collect every `stage` name in an explain tree (version-agnostic). */
function collectStageNames(node: unknown, acc: string[]): void {
  if (Array.isArray(node)) {
    for (const child of node) collectStageNames(child, acc)
    return
  }
  if (node !== null && typeof node === 'object') {
    const obj = node as Record<string, unknown>
    if (typeof obj.stage === 'string') acc.push(obj.stage)
    for (const value of Object.values(obj)) collectStageNames(value, acc)
  }
}

export function planUsesIndex(explain: Document): boolean {
  // Deep-search rather than assuming a fixed winningPlan shape — the nesting of stages
  // (queryPlan vs winningPlan, FETCH → IXSCAN) has shifted across server versions.
  const stages: string[] = []
  collectStageNames(explain, stages)
  return stages.includes('IXSCAN')
}
