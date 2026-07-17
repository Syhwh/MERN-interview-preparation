import { describe, expect, it } from 'vitest'
import {
  ApiClient,
  Point,
  registry,
  UserModel,
} from '#ex/mid/15-class-decorators'

describe('class-decorators — normal cases', () => {
  it('@sealed seals the constructor and prototype', () => {
    expect(Object.isSealed(Point)).toBe(true)
    expect(Object.isSealed(Point.prototype)).toBe(true)
  })

  it('a sealed class still constructs and its methods work', () => {
    const a = new Point(0, 0)
    const b = new Point(3, 4)
    expect(a.distanceTo(b)).toBe(5)
    expect(Object.isSealed(Point)).toBe(true) // and the decorator still applied
  })

  it('@withVersion adds a static readonly version', () => {
    expect(ApiClient.version).toBe('2.1')
  })

  it('a versioned class still behaves normally', () => {
    expect(new ApiClient().request('/users')).toBe('GET /users')
    expect(ApiClient.version).toBe('2.1') // and the decorator still applied
  })

  it('@register records the class in the provided registry', () => {
    expect(registry.get('UserModel')).toBe(UserModel)
  })

  it('a registered class can be constructed from the registry', () => {
    const Ctor = registry.get('UserModel')
    expect(Ctor).toBeDefined()
    const instance = new Ctor!('u1')
    expect(instance).toBeInstanceOf(UserModel)
  })
})

describe('class-decorators — edge cases', () => {
  it('sealing prevents adding new static members', () => {
    // Object.isSealed is the observable contract; a sealed object rejects
    // new properties (silently in sloppy mode, throwing in strict mode).
    expect(Object.isSealed(Point)).toBe(true)
    expect(Object.isExtensible(Point)).toBe(false)
  })

  it('version is not writable', () => {
    const descriptor = Object.getOwnPropertyDescriptor(ApiClient, 'version')
    expect(descriptor?.writable).toBe(false)
    expect(descriptor?.value).toBe('2.1')
  })

  it('registry is keyed by class name', () => {
    expect([...registry.keys()]).toContain('UserModel')
  })
})
