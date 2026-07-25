import { describe as group, expect, it } from 'vitest'
import type { Circle, Rectangle } from '#ex/junior/03-interfaces-vs-aliases'
import { area } from '#ex/junior/03-interfaces-vs-aliases'

group('area', () => {
  it('computes a circle area as π·r²', () => {
    const circle: Circle = { kind: 'circle', radius: 2 }
    expect(area(circle)).toBeCloseTo(Math.PI * 4)
  })

  it('computes a rectangle area as width·height', () => {
    const rect: Rectangle = { kind: 'rectangle', width: 3, height: 4 }
    expect(area(rect)).toBe(12)
  })

  it('discriminates on kind rather than on which fields are present', () => {
    const unitCircle: Circle = { kind: 'circle', radius: 1 }
    const unitSquare: Rectangle = { kind: 'rectangle', width: 1, height: 1 }
    expect(area(unitCircle)).toBeCloseTo(Math.PI)
    expect(area(unitSquare)).toBe(1)
  })

  it('handles zero-sized shapes', () => {
    expect(area({ kind: 'circle', radius: 0 })).toBe(0)
    expect(area({ kind: 'rectangle', width: 0, height: 5 })).toBe(0)
  })
})
