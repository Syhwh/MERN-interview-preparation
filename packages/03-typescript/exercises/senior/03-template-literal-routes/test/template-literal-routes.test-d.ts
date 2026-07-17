import { describe, expectTypeOf, it } from 'vitest'
import { buildPath, matchPath } from '#ex/senior/03-template-literal-routes'
import type { ExtractParams } from '#ex/senior/03-template-literal-routes'

describe('ExtractParams — type level', () => {
  it('extracts one string property per :segment', () => {
    expectTypeOf<ExtractParams<'/users/:id'>>().toEqualTypeOf<{ id: string }>()
    expectTypeOf<ExtractParams<'/users/:id/posts/:postId'>>().toEqualTypeOf<{
      id: string
      postId: string
    }>()
  })

  it('handles adjacent params and trailing static segments', () => {
    expectTypeOf<ExtractParams<'/files/:dir/:name'>>().toEqualTypeOf<{
      dir: string
      name: string
    }>()
    expectTypeOf<ExtractParams<'/users/:id/settings'>>().toEqualTypeOf<{ id: string }>()
  })

  it('yields the empty object type for param-less patterns', () => {
    expectTypeOf<ExtractParams<'/health'>>().toEqualTypeOf<{}>()
    expectTypeOf<ExtractParams<'/'>>().toEqualTypeOf<{}>()
  })

  it('turns :name? into an optional property', () => {
    expectTypeOf<ExtractParams<'/users/:id/:tab?'>>().toEqualTypeOf<{
      id: string
      tab?: string
    }>()
    expectTypeOf<ExtractParams<'/a/:x?/b'>>().toEqualTypeOf<{ x?: string }>()
  })
})

describe('buildPath — type level', () => {
  it('accepts exactly the extracted params and returns string', () => {
    expectTypeOf(buildPath('/users/:id', { id: '42' })).toEqualTypeOf<string>()
    buildPath('/health', {})
    buildPath('/users/:id/posts/:postId', { id: '1', postId: '2' })
  })

  it('rejects missing, misspelled, and extra params', () => {
    // @ts-expect-error — `id` is missing
    buildPath('/users/:id', {})
    // @ts-expect-error — misspelled key
    buildPath('/users/:id', { di: '42' })
    // @ts-expect-error — excess param not in the pattern
    buildPath('/users/:id', { id: '42', extra: 'nope' })
  })

  it('types optional params as omittable but not explicitly undefined', () => {
    buildPath('/users/:id/:tab?', { id: '1' })
    buildPath('/users/:id/:tab?', { id: '1', tab: 'posts' })
    // @ts-expect-error — exactOptionalPropertyTypes: pass a string or omit the key
    buildPath('/users/:id/:tab?', { id: '1', tab: undefined })
  })
})

describe('matchPath — type level', () => {
  it('returns the typed params or null', () => {
    expectTypeOf(matchPath('/users/:id', '/users/7')).toEqualTypeOf<{ id: string } | null>()
    expectTypeOf(matchPath('/users/:id/:tab?', '/users/7')).toEqualTypeOf<{
      id: string
      tab?: string
    } | null>()
  })

  it('forces a null check before params are usable', () => {
    const match = matchPath('/users/:id', '/users/7')
    // @ts-expect-error — match may be null; narrow first
    match.id
    if (match !== null) {
      expectTypeOf(match.id).toEqualTypeOf<string>()
    }
  })
})
