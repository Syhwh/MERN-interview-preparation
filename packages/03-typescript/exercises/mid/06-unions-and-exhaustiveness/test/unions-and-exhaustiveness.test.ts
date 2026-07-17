import { describe, expect, it } from 'vitest'
import { area, type Shape } from '#ex/mid/06-unions-and-exhaustiveness'

describe('unions and exhaustiveness — normal cases', () => {
  it('computes the area of a circle', () => {
    expect(area({ kind: 'circle', r: 2 })).toBeCloseTo(Math.PI * 4)
  })

  it('computes the area of a square', () => {
    expect(area({ kind: 'square', side: 3 })).toBe(9)
  })

  it('computes the area of a triangle', () => {
    expect(area({ kind: 'triangle', base: 3, height: 4 })).toBe(6)
  })
})

describe('unions and exhaustiveness — edge cases', () => {
  it('handles zero-sized shapes', () => {
    expect(area({ kind: 'circle', r: 0 })).toBe(0)
    expect(area({ kind: 'square', side: 0 })).toBe(0)
    expect(area({ kind: 'triangle', base: 0, height: 10 })).toBe(0)
  })

  it('dispatches purely on the kind tag', () => {
    const shapes: Shape[] = [
      { kind: 'square', side: 2 },
      { kind: 'circle', r: 1 },
    ]
    expect(shapes.map(area)).toEqual([4, Math.PI])
  })
})
