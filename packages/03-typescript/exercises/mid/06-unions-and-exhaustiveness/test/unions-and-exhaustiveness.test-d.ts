import { describe, expectTypeOf, it } from 'vitest'
import { area, type Shape } from '#ex/mid/06-unions-and-exhaustiveness'

describe('area — type level', () => {
  it('returns a number for every shape variant', () => {
    expectTypeOf(area({ kind: 'circle', r: 1 })).toEqualTypeOf<number>()
    expectTypeOf(area({ kind: 'square', side: 1 })).toEqualTypeOf<number>()
    expectTypeOf(area({ kind: 'triangle', base: 1, height: 1 })).toEqualTypeOf<number>()
  })

  it('rejects a kind that is not part of the union', () => {
    // @ts-expect-error — 'hexagon' is not a Shape kind
    area({ kind: 'hexagon', sides: 6 })
  })

  it('rejects a variant missing its required fields', () => {
    // @ts-expect-error — a circle needs r
    area({ kind: 'circle' })
  })
})

describe('Shape — discriminated union narrows on kind', () => {
  it('narrows to the matching variant inside a kind check', () => {
    const s = { kind: 'triangle', base: 2, height: 5 } as Shape
    if (s.kind === 'triangle') {
      expectTypeOf(s).toEqualTypeOf<{ kind: 'triangle'; base: number; height: number }>()
    }
  })
})
