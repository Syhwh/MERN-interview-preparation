import express from 'express'
import type { Express } from 'express'

/** An item in the collection served by `GET /items`. */
export interface Item {
  id: string
  name: string
  qty: number
}

/** The response envelope for a listing request. */
export interface ListResponse {
  items: Item[]
  page: number
  limit: number
  total: number
  totalPages: number
}

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 10
const MIN_LIMIT = 1
const MAX_LIMIT = 100

/** Fields the client is allowed to sort by. */
const SORT_FIELDS = ['id', 'name', 'qty'] as const
type SortField = (typeof SORT_FIELDS)[number]
type SortDir = 'asc' | 'desc'

function isSortField(value: string): value is SortField {
  return (SORT_FIELDS as readonly string[]).includes(value)
}

/**
 * Parse a positive integer query value, falling back to `fallback` for anything
 * missing, non-numeric, non-integer, or below 1.
 */
function parsePage(raw: unknown): number {
  if (typeof raw !== 'string') return DEFAULT_PAGE
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 1) return DEFAULT_PAGE
  return n
}

/** Parse `limit`, defaulting non-integers and clamping the value into [1, 100]. */
function parseLimit(raw: unknown): number {
  if (typeof raw !== 'string') return DEFAULT_LIMIT
  const n = Number(raw)
  if (!Number.isInteger(n)) return DEFAULT_LIMIT
  return Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, n))
}

/** Parse `field:dir`; returns null for anything malformed or unknown. */
function parseSort(raw: unknown): { field: SortField; dir: SortDir } | null {
  if (typeof raw !== 'string') return null
  const [field, dir = 'asc'] = raw.split(':')
  if (field === undefined || !isSortField(field)) return null
  if (dir !== 'asc' && dir !== 'desc') return null
  return { field, dir }
}

function compareBy(field: SortField, dir: SortDir): (a: Item, b: Item) => number {
  const sign = dir === 'asc' ? 1 : -1
  return (a, b) => {
    const av = a[field]
    const bv = b[field]
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sign
    return String(av).localeCompare(String(bv)) * sign
  }
}

export function createApp(items: readonly Item[]): Express {
  const app = express()

  app.get('/items', (req, res) => {
    const page = parsePage(req.query.page)
    const limit = parseLimit(req.query.limit)
    const sort = parseSort(req.query.sort)
    const search =
      typeof req.query.search === 'string' ? req.query.search.toLowerCase() : ''

    // Never mutate the injected array: filter() and slice() both return copies,
    // and the sort runs on the filtered copy.
    let rows = search === ''
      ? [...items]
      : items.filter((item) => item.name.toLowerCase().includes(search))

    if (sort !== null) rows = rows.slice().sort(compareBy(sort.field, sort.dir))

    const total = rows.length
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit)
    const start = (page - 1) * limit
    const pageItems = rows.slice(start, start + limit)

    const body: ListResponse = { items: pageItems, page, limit, total, totalPages }
    res.json(body)
  })

  return app
}
