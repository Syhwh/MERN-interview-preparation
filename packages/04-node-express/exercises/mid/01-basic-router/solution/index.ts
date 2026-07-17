import { randomUUID } from 'node:crypto'
import express from 'express'
import type { Express, Response } from 'express'

/** A persisted item. `id` is server-generated. */
export interface Item {
  id: string
  name: string
  qty: number
}

/** Validated item payload — defaults already applied. */
interface ItemInput {
  name: string
  qty: number
}

type ValidationResult =
  | { ok: true; value: ItemInput }
  | { ok: false; message: string }

/**
 * Hand-rolled body validation: `name` is a required non-empty string, `qty` is
 * an optional non-negative integer that defaults to 0. Returns a discriminated
 * result rather than throwing so callers stay branch-free.
 */
function validateItemInput(body: unknown): ValidationResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, message: 'Request body must be a JSON object' }
  }
  const { name, qty } = body as Record<string, unknown>

  if (typeof name !== 'string' || name.trim() === '') {
    return { ok: false, message: 'name is required and must be a non-empty string' }
  }

  let resolvedQty = 0
  if (qty !== undefined) {
    if (typeof qty !== 'number' || !Number.isInteger(qty) || qty < 0) {
      return { ok: false, message: 'qty must be a non-negative integer' }
    }
    resolvedQty = qty
  }

  return { ok: true, value: { name, qty: resolvedQty } }
}

function sendError(res: Response, status: number, message: string): void {
  res.status(status).json({ error: { message, status } })
}

export function createApp(): Express {
  const app = express()
  app.use(express.json())

  // Storage lives inside the closure — no module-level global state, so every
  // createApp() call is fully isolated (each test gets a clean store).
  const items = new Map<string, Item>()

  app.get('/items', (_req, res) => {
    res.json([...items.values()])
  })

  app.get('/items/:id', (req, res) => {
    const item = items.get(req.params.id)
    if (item === undefined) {
      sendError(res, 404, 'Item not found')
      return
    }
    res.json(item)
  })

  app.post('/items', (req, res) => {
    const result = validateItemInput(req.body)
    if (!result.ok) {
      sendError(res, 400, result.message)
      return
    }
    const item: Item = { id: randomUUID(), ...result.value }
    items.set(item.id, item)
    res.status(201).json(item)
  })

  app.put('/items/:id', (req, res) => {
    // Replace semantics: the id must already exist. Check existence before
    // validating the body so a PUT to a missing id is unambiguously a 404.
    if (!items.has(req.params.id)) {
      sendError(res, 404, 'Item not found')
      return
    }
    const result = validateItemInput(req.body)
    if (!result.ok) {
      sendError(res, 400, result.message)
      return
    }
    const item: Item = { id: req.params.id, ...result.value }
    items.set(item.id, item)
    res.json(item)
  })

  app.delete('/items/:id', (req, res) => {
    // Idempotent: deleting a missing id is still a success (the post-condition
    // "no item with this id" holds either way). 204, no body.
    items.delete(req.params.id)
    res.status(204).end()
  })

  return app
}
