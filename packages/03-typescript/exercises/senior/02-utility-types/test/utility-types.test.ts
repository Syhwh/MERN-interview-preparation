import { describe, expect, it } from 'vitest'
import { exact } from '#ex/senior/02-utility-types'

// The stub's `Exact` is `never`, which collapses the returned function's parameter
// type until it is implemented. Loosen the signature here — this file only checks
// runtime behavior; all type precision is asserted in utility-types.test-d.ts.
const exactIdentity = exact as <Shape>() => (value: Shape) => Shape

describe('exact — normal cases', () => {
  it('returns the exact reference it was given (identity, no copy)', () => {
    const config = { port: 8080, host: 'localhost' }
    const result = exactIdentity<{ port: number; host: string }>()(config)
    expect(result).toBe(config)
  })

  it('can be used as a reusable validator factory', () => {
    const defineConfig = exactIdentity<{ port: number }>()
    expect(defineConfig({ port: 1 })).toEqual({ port: 1 })
    expect(defineConfig({ port: 2 })).toEqual({ port: 2 })
  })
})

describe('exact — edge cases', () => {
  it('passes primitives through untouched', () => {
    expect(exactIdentity<number>()(42)).toBe(42)
    expect(exactIdentity<string>()('')).toBe('')
  })

  it('does not mutate or clone the value', () => {
    const value = { nested: { keep: true } }
    const result = exactIdentity<typeof value>()(value)
    expect(result.nested).toBe(value.nested)
  })
})
