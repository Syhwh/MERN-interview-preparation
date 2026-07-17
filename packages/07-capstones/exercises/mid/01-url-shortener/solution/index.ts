/**
 * A small URL-shortener service.
 *
 * `createApp(store)` returns an Express 5 app; the persistence + code-generation
 * boundary is injected as a `LinkStore`. `createInMemoryStore()` is the
 * reference in-memory implementation, backed by a Map with counter-based codes.
 */
import express from 'express'
import type { Express, NextFunction, Request, Response } from 'express'
import { z } from 'zod'

/** A stored short link. `createdAt` is an ISO-8601 timestamp. */
export interface ShortLink {
  code: string
  url: string
  clicks: number
  createdAt: string
}

/**
 * Persistence + code-generation boundary.
 *
 * The store owns short-code generation because it owns the state that makes a
 * code collision-free. Routes never invent codes themselves.
 */
export interface LinkStore {
  save(url: string): ShortLink
  get(code: string): ShortLink | undefined
  recordClick(code: string): ShortLink | undefined
}

const BASE62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** Encode a non-negative integer as a URL-safe base62 string. */
function toBase62(n: number): string {
  if (n === 0) return BASE62.charAt(0)
  let out = ''
  let value = n
  while (value > 0) {
    out = BASE62.charAt(value % 62) + out
    value = Math.floor(value / 62)
  }
  return out
}

/**
 * In-memory LinkStore. Codes are the base62 encoding of a monotonic counter,
 * so collisions are impossible by construction — no retry loop, no set of taken
 * codes. The counter starts high enough that early codes are 4+ characters
 * rather than "0", "1", ... See SOLUTION.md for the random-code tradeoff.
 */
export function createInMemoryStore(): LinkStore {
  const links = new Map<string, ShortLink>()
  let counter = 1_000_000

  return {
    save(url) {
      const code = toBase62(counter)
      counter += 1
      const link: ShortLink = { code, url, clicks: 0, createdAt: new Date().toISOString() }
      links.set(code, link)
      return link
    },
    get(code) {
      return links.get(code)
    },
    recordClick(code) {
      const link = links.get(code)
      if (link === undefined) return undefined
      const updated: ShortLink = { ...link, clicks: link.clicks + 1 }
      links.set(code, updated)
      return updated
    },
  }
}

const ShortenBodySchema = z.object({
  url: z
    .string({ required_error: 'url is required' })
    .url('must be a valid URL')
    .refine((value) => {
      try {
        const { protocol } = new URL(value)
        return protocol === 'http:' || protocol === 'https:'
      } catch {
        return false
      }
    }, 'must be an http(s) URL'),
})

interface ErrorIssue {
  path: (string | number)[]
  message: string
}

function sendError(res: Response, status: number, error: string, zodError?: z.ZodError): void {
  const issues: ErrorIssue[] | undefined = zodError?.issues.map((issue) => ({
    path: issue.path,
    message: issue.message,
  }))
  res.status(status).json({ error, ...(issues !== undefined ? { issues } : {}) })
}

export function createApp(store: LinkStore): Express {
  const app = express()
  app.use(express.json())

  app.post('/shorten', (req, res) => {
    const parsed = ShortenBodySchema.safeParse(req.body)
    if (!parsed.success) return sendError(res, 400, 'invalid request body', parsed.error)
    const link = store.save(parsed.data.url)
    const host = req.get('host') ?? 'localhost'
    const shortUrl = `${req.protocol}://${host}/${link.code}`
    res.status(201).json({ code: link.code, shortUrl })
  })

  app.get('/api/:code/stats', (req, res) => {
    const link = store.get(req.params.code)
    if (link === undefined) return sendError(res, 404, `unknown code '${req.params.code}'`)
    res.json({
      code: link.code,
      url: link.url,
      clicks: link.clicks,
      createdAt: link.createdAt,
    })
  })

  app.get('/:code', (req, res) => {
    const link = store.recordClick(req.params.code)
    if (link === undefined) return sendError(res, 404, `unknown code '${req.params.code}'`)
    res.redirect(302, link.url)
  })

  // Keep framework-level failures on the JSON error contract.
  app.use((req: Request, res: Response) => {
    sendError(res, 404, `no route for ${req.method} ${req.path}`)
  })
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError) return sendError(res, 400, 'malformed JSON body')
    sendError(res, 500, 'internal server error')
  })

  return app
}
