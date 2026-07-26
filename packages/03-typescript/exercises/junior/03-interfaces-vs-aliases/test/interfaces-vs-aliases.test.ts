import { describe as group, expect, it } from 'vitest'
import {
  loadSelectedImplementation,
  unsafeTypeConstructs,
} from '#source-policy'
import type { Circle, Rectangle } from '#ex/junior/03-interfaces-vs-aliases'
import { area } from '#ex/junior/03-interfaces-vs-aliases'

group('discriminated-union source policy', () => {
  const { sourceFile } = loadSelectedImplementation(import.meta.url)

  it('uses no any, assertions, or non-null assertions anywhere in the exercise', () => {
    expect(
      unsafeTypeConstructs(sourceFile),
      '03-interfaces-vs-aliases forbids any, as/type assertions, and non-null assertions across the implementation',
    ).toEqual([])
  })
})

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
    const circleWithForeignFields: Circle & { width: number; height: number } = {
      kind: 'circle',
      radius: 2,
      width: 100,
      height: 100,
    }
    const rectangleWithForeignField: Rectangle & { radius: number } = {
      kind: 'rectangle',
      width: 3,
      height: 4,
      radius: 100,
    }
    expect(area(circleWithForeignFields)).toBeCloseTo(Math.PI * 4)
    expect(area(rectangleWithForeignField)).toBe(12)
  })

  it('handles zero-sized shapes', () => {
    expect(area({ kind: 'circle', radius: 0 })).toBe(0)
    expect(area({ kind: 'rectangle', width: 0, height: 5 })).toBe(0)
  })
})
