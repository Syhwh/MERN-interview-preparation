import { describe, expect, it } from 'vitest'
import { buildPath, matchPath } from '#ex/senior/03-template-literal-routes'

// The stub's ExtractParams is `never` until implemented, which collapses both
// signatures. Loosen them here — this file only checks runtime behavior; all
// type precision is asserted in template-literal-routes.test-d.ts.
const build = buildPath as (pattern: string, params: Record<string, string>) => string
const match = matchPath as (pattern: string, actual: string) => Record<string, string> | null

describe('template-literal routes — normal cases', () => {
  it('substitutes required params', () => {
    expect(build('/users/:id/posts/:postId', { id: '42', postId: '7' })).toBe(
      '/users/42/posts/7',
    )
  })

  it('substitutes adjacent params', () => {
    expect(build('/files/:dir/:name', { dir: 'docs', name: 'a.txt' })).toBe(
      '/files/docs/a.txt',
    )
  })

  it('URL-encodes substituted values', () => {
    expect(build('/search/:q', { q: 'a b/c' })).toBe('/search/a%20b%2Fc')
  })

  it('includes an optional param when present, drops its segment when absent', () => {
    expect(build('/users/:id/:tab?', { id: '42', tab: 'posts' })).toBe('/users/42/posts')
    expect(build('/users/:id/:tab?', { id: '42' })).toBe('/users/42')
  })

  it('matches and decodes params from an actual path', () => {
    expect(match('/users/:id', '/users/42')).toEqual({ id: '42' })
    expect(match('/files/:name', '/files/a%20b%2Fc')).toEqual({ name: 'a b/c' })
  })

  it('matches static patterns to an empty params object', () => {
    expect(match('/health', '/health')).toEqual({})
  })

  it('returns null when a static segment differs', () => {
    expect(match('/users/:id', '/teams/42')).toBeNull()
  })
})

describe('template-literal routes — edge cases', () => {
  it('buildPath throws a descriptive error when a required param is missing', () => {
    expect(() => build('/users/:id', {})).toThrow(/missing required param ":id".*\/users\/:id/)
  })

  it('buildPath preserves leading and trailing slashes', () => {
    expect(build('/users/:id/', { id: '1' })).toBe('/users/1/')
    expect(build('/health', {})).toBe('/health')
  })

  it('matchPath rejects segment-count mismatches in both directions', () => {
    expect(match('/users/:id', '/users/1/extra')).toBeNull()
    expect(match('/users/:id', '/users')).toBeNull()
  })

  it('matchPath rejects an empty segment where a required param belongs', () => {
    expect(match('/users/:id', '/users/')).toBeNull()
    expect(match('/a/:x/b', '/a//b')).toBeNull()
  })

  it('matchPath handles a trailing optional param', () => {
    expect(match('/u/:id/:tab?', '/u/1')).toEqual({ id: '1' })
    expect(match('/u/:id/:tab?', '/u/1/posts')).toEqual({ id: '1', tab: 'posts' })
    const withoutTab = match('/u/:id/:tab?', '/u/1')
    expect(withoutTab && Object.hasOwn(withoutTab, 'tab')).toBe(false)
  })

  it('matchPath handles an optional param in the middle', () => {
    expect(match('/a/:x?/b', '/a/b')).toEqual({})
    expect(match('/a/:x?/b', '/a/c/b')).toEqual({ x: 'c' })
    expect(match('/a/:x?/b', '/a/c/d')).toBeNull()
  })

  it('binds consecutive optional params greedily left-to-right', () => {
    expect(match('/a/:x?/:y?', '/a/b')).toEqual({ x: 'b' })
    expect(match('/a/:x?/:y?', '/a/b/c')).toEqual({ x: 'b', y: 'c' })
    expect(match('/a/:x?/:y?', '/a')).toEqual({})
  })

  it('matchPath returns null (never throws) on malformed percent-encoding', () => {
    expect(match('/f/:name', '/f/%ZZ')).toBeNull()
  })
})
