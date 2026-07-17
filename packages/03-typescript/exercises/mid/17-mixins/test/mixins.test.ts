import { describe, expect, it } from 'vitest'
import {
  Entity,
  FullEntity,
  SerializableEntity,
  TimestampedEntity,
} from '#ex/mid/17-mixins'

describe('mixins — normal cases', () => {
  it('Timestamped adds a createdAt Date and preserves the base', () => {
    const e = new TimestampedEntity('e1')
    expect(e.id).toBe('e1')
    expect(e.createdAt).toBeInstanceOf(Date)
    // exercise the mixin's behaviour, not just its shape
    expect(e.age(new Date(e.createdAt.getTime() + 1000))).toBe(1000)
  })

  it('age is measured against createdAt', () => {
    const e = new TimestampedEntity('e1')
    const later = new Date(e.createdAt.getTime() + 5000)
    expect(e.age(later)).toBe(5000)
  })

  it('Serializable adds toJSON over the base fields', () => {
    const e = new SerializableEntity('e2')
    expect(JSON.parse(e.toJSON())).toEqual({ id: 'e2' })
  })

  it('the composed class has every mixed-in member', () => {
    const e = new FullEntity('e3')
    expect(e.id).toBe('e3')
    expect(e.createdAt).toBeInstanceOf(Date)
    // both mixed-in methods must actually work, not merely exist
    expect(e.age(new Date(e.createdAt.getTime() + 2000))).toBe(2000)
    expect(JSON.parse(e.toJSON()).id).toBe('e3')
  })

  it('the composed toJSON serialises base + timestamp fields', () => {
    const e = new FullEntity('e4')
    const json = JSON.parse(e.toJSON())
    expect(json.id).toBe('e4')
    expect(typeof json.createdAt).toBe('string') // Date serialised to ISO
  })
})

describe('mixins — edge cases', () => {
  it('a composed instance is still an instance of the base class', () => {
    const e = new FullEntity('e5')
    expect(e).toBeInstanceOf(Entity)
    expect(JSON.parse(e.toJSON()).id).toBe('e5')
  })

  it('two instances have independent state', () => {
    const a = new TimestampedEntity('a')
    const b = new TimestampedEntity('b')
    expect(a.id).toBe('a')
    expect(b.id).toBe('b')
    // serialised output reflects each instance's own state
    expect(a.age(new Date(a.createdAt.getTime() + 10))).toBe(10)
    expect(b.age(new Date(b.createdAt.getTime() + 20))).toBe(20)
  })

  it('age with no argument uses "now" (non-negative)', () => {
    const e = new TimestampedEntity('e6')
    expect(e.age()).toBeGreaterThanOrEqual(0)
  })
})
