import { describe, expect, it } from 'vitest'
import { Settings } from '#ex/mid/16-accessor-and-field-decorators'

describe('accessor-and-field-decorators — normal cases', () => {
  it('@clamp keeps an in-range assignment as-is', () => {
    const s = new Settings()
    s.volume = 42
    expect(s.volume).toBe(42)
    // but an out-of-range one is clamped (proves the decorator is active)
    s.volume = 250
    expect(s.volume).toBe(100)
  })

  it('@clamp clamps assignments above the max', () => {
    const s = new Settings()
    s.volume = 200
    expect(s.volume).toBe(100)
  })

  it('@clamp clamps assignments below the min', () => {
    const s = new Settings()
    s.volume = -10
    expect(s.volume).toBe(0)
  })

  it('@clamp clamps an out-of-range initial value', () => {
    const s = new Settings()
    expect(s.brightness).toBe(100) // 500 clamped down on init
  })

  it('an in-range initial value is untouched', () => {
    const s = new Settings()
    expect(s.volume).toBe(50)
    // while an out-of-range initial value is clamped on construction
    expect(s.brightness).toBe(100)
  })

  it('@defaultValue applies the default when no initializer is given', () => {
    const s = new Settings()
    expect(s.theme).toBe('dark')
    expect(s.notifications).toBe(true)
  })
})

describe('accessor-and-field-decorators — edge cases', () => {
  it('clamping applies on every assignment, not just the first', () => {
    const s = new Settings()
    s.volume = 80
    expect(s.volume).toBe(80)
    s.volume = 999
    expect(s.volume).toBe(100)
    s.volume = -5
    expect(s.volume).toBe(0)
  })

  it('exact boundary values are preserved', () => {
    const s = new Settings()
    s.volume = 0
    expect(s.volume).toBe(0)
    s.volume = 100
    expect(s.volume).toBe(100)
    // just past the boundary is clamped
    s.volume = 101
    expect(s.volume).toBe(100)
  })

  it('two instances hold independent accessor state', () => {
    const a = new Settings()
    const b = new Settings()
    a.volume = 10
    b.volume = 900 // out of range → clamped, independently of a
    expect(a.volume).toBe(10)
    expect(b.volume).toBe(100)
  })
})
