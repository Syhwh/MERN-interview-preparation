import { describe, expectTypeOf, it } from 'vitest'
import { Box, type Err, type Ok, Result, TypedMap } from '#ex/mid/12-generic-classes'

describe('generic-classes — type-level contract', () => {
  it('Box.map changes the element type', () => {
    const b = new Box(3)
    expectTypeOf(b).toEqualTypeOf<Box<number>>()
    expectTypeOf(b.map((n) => `#${n}`)).toEqualTypeOf<Box<string>>()
    expectTypeOf(b.get()).toEqualTypeOf<number>()
  })

  it('Result.ok / Result.err produce Result<T, E>', () => {
    expectTypeOf(Result.ok<number>(1)).toEqualTypeOf<Result<number, Error>>()
    expectTypeOf(Result.err<number, string>('bad')).toEqualTypeOf<
      Result<number, string>
    >()
  })

  it('isOk narrows the union to Ok, exposing value', () => {
    const r: Result<number, string> = Result.ok(1)
    if (r.isOk()) {
      expectTypeOf(r).toEqualTypeOf<Ok<number, string>>()
      expectTypeOf(r.value).toEqualTypeOf<number>()
    }
  })

  it('isErr narrows to Err, exposing error', () => {
    const r: Result<number, string> = Result.err('boom')
    if (r.isErr()) {
      expectTypeOf(r).toEqualTypeOf<Err<number, string>>()
      expectTypeOf(r.error).toEqualTypeOf<string>()
    }
  })

  it('Result.map rewrites the success type parameter', () => {
    const r: Result<number, string> = Result.ok(1)
    expectTypeOf(r.map((n) => n > 0)).toEqualTypeOf<Result<boolean, string>>()
  })

  it('TypedMap is generic in both key and value', () => {
    const m = new TypedMap<string, number>()
    expectTypeOf(m.get('a')).toEqualTypeOf<number | undefined>()
    expectTypeOf(m.keys()).toEqualTypeOf<string[]>()
    expectTypeOf(m.values()).toEqualTypeOf<number[]>()
    expectTypeOf(m.entries()).toEqualTypeOf<[string, number][]>()
    expectTypeOf(m.set('a', 1)).toEqualTypeOf<TypedMap<string, number>>()

    // @ts-expect-error — value must be a number
    m.set('a', 'not a number')
  })
})
