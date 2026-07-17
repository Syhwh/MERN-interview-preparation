/**
 * Express 5 server for the /notes API.
 *
 * Every request is validated with the shared contract schemas; every error
 * response is built through one helper so it cannot drift off ApiErrorSchema;
 * every success body is serialized through the contract so a route structurally
 * cannot return an off-contract shape. The repo is an injected interface so the
 * routes are storage-agnostic and every test boot gets a fresh store.
 */
import express from 'express'
import type { Express, NextFunction, Request, Response } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { CreateNoteInputSchema, NoteSchema } from './contract.js'
import type { ApiError, ApiIssue, Note } from './contract.js'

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
  const notes = new Map<string, Note>()
  return {
    insert(note) {
      notes.set(note.id, note)
    },
    get(id) {
      return notes.get(id)
    },
    list() {
      return [...notes.values()]
    },
    remove(id) {
      return notes.delete(id)
    },
  }
}

/** Every error leaves through here, so ApiErrorSchema conformance is structural. */
function sendError(res: Response, status: number, message: string, zodError?: z.ZodError): void {
  const issues = zodError?.issues.map(
    (issue): ApiIssue => ({ path: issue.path, message: issue.message }),
  )
  const body: ApiError = {
    error: { message, status, ...(issues !== undefined ? { issues } : {}) },
  }
  res.status(status).json(body)
}

export function createServer(repo: NoteRepo): Express {
  const app = express()
  app.use(express.json())

  app.post('/notes', (req, res) => {
    const parsed = CreateNoteInputSchema.safeParse(req.body)
    if (!parsed.success) return sendError(res, 400, 'invalid note payload', parsed.error)
    const note: Note = {
      id: randomUUID(),
      title: parsed.data.title,
      body: parsed.data.body,
      createdAt: new Date().toISOString(),
    }
    repo.insert(note)
    res.status(201).json(NoteSchema.parse(note))
  })

  app.get('/notes', (_req, res) => {
    res.json(z.array(NoteSchema).parse(repo.list()))
  })

  app.get('/notes/:id', (req, res) => {
    const note = repo.get(req.params.id)
    if (note === undefined) return sendError(res, 404, `note '${req.params.id}' not found`)
    res.json(NoteSchema.parse(note))
  })

  app.delete('/notes/:id', (req, res) => {
    const existed = repo.remove(req.params.id)
    if (!existed) return sendError(res, 404, `note '${req.params.id}' not found`)
    res.status(204).end()
  })

  // Keep framework-level failures on-contract.
  app.use((req: Request, res: Response) => {
    sendError(res, 404, `no route for ${req.method} ${req.path}`)
  })
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError) return sendError(res, 400, 'malformed JSON body')
    sendError(res, 500, 'internal server error')
  })

  return app
}
