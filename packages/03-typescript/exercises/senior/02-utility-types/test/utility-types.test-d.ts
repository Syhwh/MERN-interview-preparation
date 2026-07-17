import { describe, expectTypeOf, it } from 'vitest'
import { exact } from '#ex/senior/02-utility-types'
import type {
  DeepPartial,
  DeepReadonly,
  Exact,
  Mutable,
  OptionalKeys,
  RequireAtLeastOne,
  RequiredKeys,
} from '#ex/senior/02-utility-types'

describe('DeepPartial', () => {
  it('recurses objects and applies the container rules', () => {
    interface Profile {
      name: string
      address: { city: string; geo: { lat: number; lng: number } }
      tags: string[]
      pair: [string, number]
      createdAt: Date
      onSave: (draft: boolean) => void
      meta: Map<string, number>
      ids: Set<number>
    }
    expectTypeOf<DeepPartial<Profile>>().toEqualTypeOf<{
      name?: string
      address?: { city?: string; geo?: { lat?: number; lng?: number } }
      tags?: string[]
      pair?: [string, number]
      createdAt?: Date
      onSave?: (draft: boolean) => void
      meta?: Map<string, number>
      ids?: Set<number>
    }>()
  })

  it('recurses array elements without unioning undefined into the array', () => {
    expectTypeOf<DeepPartial<{ rows: Array<{ id: number }> }>>().toEqualTypeOf<{
      rows?: Array<{ id?: number }>
    }>()
  })

  it('preserves tuples element-wise (same length, elements recursed, not optional)', () => {
    expectTypeOf<DeepPartial<[{ x: number }, string]>>().toEqualTypeOf<
      [{ x?: number }, string]
    >()
  })

  it('passes primitives through', () => {
    expectTypeOf<DeepPartial<number>>().toEqualTypeOf<number>()
    expectTypeOf<DeepPartial<string | null>>().toEqualTypeOf<string | null>()
  })
})

describe('DeepReadonly', () => {
  it('applies readonly recursively; arrays and tuples keep their shape', () => {
    expectTypeOf<DeepReadonly<{ a: { b: number[] }; t: [string, { c: boolean }] }>>().toEqualTypeOf<{
      readonly a: { readonly b: readonly number[] }
      readonly t: readonly [string, { readonly c: boolean }]
    }>()
  })

  it('leaves functions and built-ins untouched', () => {
    expectTypeOf<DeepReadonly<{ fn: () => void; at: Date }>>().toEqualTypeOf<{
      readonly fn: () => void
      readonly at: Date
    }>()
  })
})

describe('Mutable', () => {
  it('strips readonly shallowly and keeps optionality', () => {
    expectTypeOf<Mutable<{ readonly a: number; readonly b?: string }>>().toEqualTypeOf<{
      a: number
      b?: string
    }>()
  })

  it('is shallow: nested readonly survives', () => {
    expectTypeOf<Mutable<{ readonly outer: { readonly inner: number } }>>().toEqualTypeOf<{
      outer: { readonly inner: number }
    }>()
  })
})

describe('RequireAtLeastOne', () => {
  type Contact = { email?: string; sms?: string; push?: string }
  type Notify = RequireAtLeastOne<Contact, 'email' | 'sms'>

  it('accepts any combination providing at least one required key', () => {
    const viaEmail: Notify = { email: 'a@b.c' }
    const viaSms: Notify = { sms: '+15550100', push: 'token' }
    const both: Notify = { email: 'a@b.c', sms: '+15550100' }
    expectTypeOf(viaEmail).toExtend<Contact>()
    expectTypeOf(viaSms).toExtend<Contact>()
    expectTypeOf(both).toExtend<Contact>()
  })

  it('rejects zero of the required keys', () => {
    const anchor: Notify = { email: 'a@b.c' } // positive anchor: a valid value exists
    // @ts-expect-error — neither email nor sms provided
    const none: Notify = { push: 'token' }
    // @ts-expect-error — empty object
    const empty: Notify = {}
    expectTypeOf(anchor).toExtend<Contact>()
  })

  it('defaults K to keyof T', () => {
    type AnyOne = RequireAtLeastOne<Contact>
    const ok: AnyOne = { push: 'token' }
    // @ts-expect-error — at least one of ANY key is required
    const empty: AnyOne = {}
    expectTypeOf(ok).toExtend<Contact>()
  })
})

describe('OptionalKeys / RequiredKeys', () => {
  it('classifies by the ? modifier, not the value type', () => {
    type Config = { id: number; name?: string; email?: string; raw: string | undefined }
    expectTypeOf<OptionalKeys<Config>>().toEqualTypeOf<'name' | 'email'>()
    // `raw` allows undefined but is NOT optional — exactOptionalPropertyTypes semantics.
    expectTypeOf<RequiredKeys<Config>>().toEqualTypeOf<'id' | 'raw'>()
  })

  it('handles the all-required and all-optional extremes', () => {
    expectTypeOf<OptionalKeys<{ a: 1; b: 2 }>>().toEqualTypeOf<never>()
    expectTypeOf<RequiredKeys<{ a?: 1; b?: 2 }>>().toEqualTypeOf<never>()
    // Positive anchors so a `never` stub cannot satisfy this block.
    expectTypeOf<OptionalKeys<{ a?: 1; b?: 2 }>>().toEqualTypeOf<'a' | 'b'>()
    expectTypeOf<RequiredKeys<{ a: 1; b: 2 }>>().toEqualTypeOf<'a' | 'b'>()
  })
})

describe('Exact and exact()', () => {
  type Shape = { port: number; host?: string }

  it('resolves to T for exact fits and never otherwise', () => {
    expectTypeOf<Exact<{ port: number }, Shape>>().toEqualTypeOf<{ port: number }>()
    expectTypeOf<Exact<{ port: number; host: string }, Shape>>().toEqualTypeOf<{
      port: number
      host: string
    }>()
    expectTypeOf<Exact<{ port: number; debug: true }, Shape>>().toEqualTypeOf<never>()
    expectTypeOf<Exact<{ host: string }, Shape>>().toEqualTypeOf<never>()
  })

  it('exact() accepts exact values and returns Shape', () => {
    const defineConfig = exact<Shape>()
    expectTypeOf(defineConfig({ port: 8080, host: 'local' })).toEqualTypeOf<Shape>()
  })

  it('exact() rejects excess properties — even on widened values', () => {
    const defineConfig = exact<Shape>()
    expectTypeOf(defineConfig({ port: 8080 })).toEqualTypeOf<Shape>() // positive anchor
    // @ts-expect-error — excess (typo'd) property on a fresh literal
    defineConfig({ port: 8080, hots: 'local' })

    const widened = { port: 8080, debug: true }
    // @ts-expect-error — excess property survives widening but Exact still rejects it
    defineConfig(widened)
  })

  it('exact() rejects missing required properties', () => {
    const defineConfig = exact<Shape>()
    expectTypeOf(defineConfig({ port: 8080 })).toEqualTypeOf<Shape>() // positive anchor
    // @ts-expect-error — port is required by Shape
    defineConfig({ host: 'local' })
  })
})
