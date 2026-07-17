/**
 * Express 5 server for the /notes API.
 *
 * All request validation goes through the shared contract schemas; every error
 * response conforms to `ApiErrorSchema`; every success body is serialized
 * through the contract so a route cannot accidentally return an off-contract
 * shape.
 *
 * See README.md for the full contract.
 *
 * STUB NOTE: both factories throw `Not implemented`.
 */
import type { Express } from 'express'
import type { Note } from './contract.js'

/** Minimal persistence boundary so the routes stay testable and storage-agnostic. */
export interface NoteRepo {
  insert(note: Note): void
  get(id: string): Note | undefined
  list(): Note[]
  /** Remove a note; returns true if it existed. */
  remove(id: string): boolean
}

/** In-memory NoteRepo backed by a Map. */
export function createRepo(): NoteRepo {
  throw new Error('Not implemented')
}

/**
 * Build the app. Routes:
 * - POST   /notes      → 201 Note | 400 ApiError (zod issues)
 * - GET    /notes      → 200 Note[]
 * - GET    /notes/:id  → 200 Note | 404 ApiError
 * - DELETE /notes/:id  → 204 (no body) | 404 ApiError
 */
export function createServer(repo: NoteRepo): Express {
  throw new Error('Not implemented')
}
