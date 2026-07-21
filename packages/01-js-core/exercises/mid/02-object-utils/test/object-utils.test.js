import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { getPath, mapValues, omit, pick, shallowMerge } from '../src/index.js'

describe('pick', () => {
  describe('correctness', () => {
    it('keeps only the requested own keys', () => {
      expect(pick({ a: 1, b: 2, c: 3 }, ['a', 'c'])).toEqual({ a: 1, c: 3 })
    })
    it('keeps a representative mix of value types', () => {
      const obj = { a: 0, b: '', c: false, d: null, e: [1] }
      expect(pick(obj, ['a', 'b', 'c', 'd'])).toEqual({
        a: 0,
        b: '',
        c: false,
        d: null,
      })
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('skips keys not present as own properties (not set to undefined)', () => {
      const result = pick({ a: 1 }, ['a', 'missing'])
      expect(result).toEqual({ a: 1 })
      expect('missing' in result).toBe(false)
    })
    it('copies an own key whose value is undefined (own-ness, not truthiness)', () => {
      const result = pick({ a: undefined, b: 2 }, ['a'])
      expect('a' in result).toBe(true)
      expect(result.a).toBeUndefined()
    })
    it('never picks inherited keys', () => {
      const proto = { inherited: 'x' }
      const obj = Object.create(proto)
      obj.own = 'y'
      expect(pick(obj, ['inherited', 'own'])).toEqual({ own: 'y' })
    })
    it('empty key list and empty object yield {}', () => {
      expect(pick({ a: 1 }, [])).toEqual({})
      expect(pick({}, ['a'])).toEqual({})
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen input and returns a new object', () => {
      const src = deepFreeze({ a: 1, b: 2 })
      const out = pick(src, ['a'])
      expect(out).not.toBe(src)
      expect(out).toEqual({ a: 1 })
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(pick, { a: 1, b: 2 }, ['a', 'b'])
    })
  })
})

describe('omit', () => {
  describe('correctness', () => {
    it('drops the requested keys, keeps the rest', () => {
      expect(omit({ a: 1, b: 2, c: 3 }, ['b'])).toEqual({ a: 1, c: 3 })
    })
    it('drops several keys at once', () => {
      expect(omit({ a: 1, b: 2, c: 3, d: 4 }, ['a', 'c'])).toEqual({ b: 2, d: 4 })
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('keeps own keys whose value is undefined', () => {
      const result = omit({ a: undefined, b: 2 }, ['b'])
      expect('a' in result).toBe(true)
      expect(result.a).toBeUndefined()
    })
    it('dropping a non-present key is a no-op', () => {
      expect(omit({ a: 1 }, ['nope'])).toEqual({ a: 1 })
    })
    it('never carries inherited keys into the result', () => {
      const proto = { inherited: 'x' }
      const obj = Object.create(proto)
      obj.own = 'y'
      expect(omit(obj, [])).toEqual({ own: 'y' })
    })
    it('empty object yields {}', () => {
      expect(omit({}, ['a'])).toEqual({})
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen input and returns a new object', () => {
      const src = deepFreeze({ a: 1, b: 2 })
      const out = omit(src, ['a'])
      expect(out).not.toBe(src)
      expect(out).toEqual({ b: 2 })
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(omit, { a: 1, b: 2 }, ['a'])
    })
  })
})

describe('shallowMerge', () => {
  describe('correctness', () => {
    it('combines objects left-to-right, later wins', () => {
      expect(shallowMerge({ a: 1, b: 1 }, { b: 2, c: 3 })).toEqual({
        a: 1,
        b: 2,
        c: 3,
      })
    })
    it('merges three objects with cascading overrides', () => {
      expect(shallowMerge({ a: 1 }, { a: 2, b: 2 }, { b: 3, c: 3 })).toEqual({
        a: 2,
        b: 3,
        c: 3,
      })
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('ignores null and undefined arguments', () => {
      expect(shallowMerge(null, { a: 1 }, undefined, { b: 2 })).toEqual({
        a: 1,
        b: 2,
      })
    })
    it('zero arguments yields {}', () => {
      expect(shallowMerge()).toEqual({})
    })
    it("a later object's explicit undefined overrides an earlier value", () => {
      const out = shallowMerge({ a: 1 }, { a: undefined })
      expect('a' in out).toBe(true)
      expect(out.a).toBeUndefined()
    })
    it('copies own enumerable keys only (no inherited)', () => {
      const proto = { inherited: 'x' }
      const src = Object.create(proto)
      src.own = 'y'
      expect(shallowMerge(src)).toEqual({ own: 'y' })
    })
  })

  describe('purity', () => {
    it('returns a NEW object, never one of the inputs, and does not mutate them', () => {
      const a = deepFreeze({ a: 1 })
      const b = deepFreeze({ b: 2 })
      const out = shallowMerge(a, b)
      expect(out).not.toBe(a)
      expect(out).not.toBe(b)
      expect(out).toEqual({ a: 1, b: 2 })
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(shallowMerge, { a: 1 }, { b: 2 })
    })
  })
})

describe('getPath', () => {
  describe('correctness', () => {
    it('reads a deeply nested value', () => {
      expect(getPath({ a: { b: { c: 42 } } }, 'a.b.c')).toBe(42)
    })
    it('reads a single-segment path', () => {
      expect(getPath({ a: 1 }, 'a')).toBe(1)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('returns the fallback when an intermediate segment is missing', () => {
      expect(getPath({ a: {} }, 'a.b.c', 'none')).toBe('none')
    })
    it('short-circuits to the fallback on a nullish intermediate segment', () => {
      expect(getPath({ a: null }, 'a.b', 'fb')).toBe('fb')
    })
    it('returns undefined by default when the terminal is missing', () => {
      expect(getPath({}, 'a.b.c')).toBeUndefined()
    })
    it('returns the fallback when the terminal own value is undefined', () => {
      expect(getPath({ a: undefined }, 'a', 'fb')).toBe('fb')
    })
    it('preserves a falsy TERMINAL value (0, false, "", null) rather than fallback', () => {
      expect(getPath({ a: 0 }, 'a', 'fb')).toBe(0)
      expect(getPath({ a: false }, 'a', 'fb')).toBe(false)
      expect(getPath({ a: '' }, 'a', 'fb')).toBe('')
      expect(getPath({ a: null }, 'a', 'fb')).toBeNull()
    })
    it('reading through a primitive yields the fallback, not a throw', () => {
      expect(getPath({ a: 5 }, 'a.b', 'fb')).toBe('fb')
    })
  })

  describe('quality', () => {
    it('does not mutate a frozen input', () => {
      const src = deepFreeze({ a: { b: { c: 42 } } })
      expect(getPath(src, 'a.b.c')).toBe(42)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(getPath, { a: { b: 1 } }, 'a.b')
    })
  })
})

describe('mapValues', () => {
  describe('correctness', () => {
    it('transforms every value', () => {
      expect(mapValues({ x: 1, y: 2 }, (v) => v * 10)).toEqual({ x: 10, y: 20 })
    })
    it('passes the key as the second argument', () => {
      expect(mapValues({ a: 1, b: 2 }, (v, k) => `${k}=${v}`)).toEqual({
        a: 'a=1',
        b: 'b=2',
      })
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty object yields {}', () => {
      expect(mapValues({}, (v) => v)).toEqual({})
    })
    it('maps own enumerable keys only (no inherited)', () => {
      const proto = { inherited: 'x' }
      const obj = Object.create(proto)
      obj.own = 1
      expect(mapValues(obj, (v) => v)).toEqual({ own: 1 })
    })
    it('preserves key insertion order', () => {
      const out = mapValues({ b: 1, a: 1, c: 1 }, (v) => v)
      expect(Object.keys(out)).toEqual(['b', 'a', 'c'])
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen input and returns a new object', () => {
      const src = deepFreeze({ a: 1, b: 2 })
      const out = mapValues(src, (v) => v * 2)
      expect(out).not.toBe(src)
      expect(out).toEqual({ a: 2, b: 4 })
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(mapValues, { a: 1 }, (v) => v + 1)
    })
  })
})

describe('prototype pollution (cross-cutting — pinned)', () => {
  // JSON.parse is the only way to obtain an OWN "__proto__" key; an object literal sets
  // the prototype instead. This is exactly the shape that arrives from a request body,
  // and `result[key] = value` / Object.assign both route through [[Set]], which hands
  // that key to the inherited __proto__ accessor.
  const evil = () => JSON.parse('{"__proto__":{"polluted":"yes"},"safe":1}')

  it('shallowMerge does not let a "__proto__" key repoint the result prototype', () => {
    const result = shallowMerge({}, evil())
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(result.polluted).toBeUndefined()
    expect(result.safe).toBe(1)
  })
  it('pick does not let a "__proto__" key repoint the result prototype', () => {
    const result = pick(evil(), ['__proto__', 'safe'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(result.polluted).toBeUndefined()
    expect(result.safe).toBe(1)
  })
  it('omit and mapValues keep Object.prototype as the result prototype', () => {
    expect(Object.getPrototypeOf(omit(evil(), []))).toBe(Object.prototype)
    expect(Object.getPrototypeOf(mapValues(evil(), (v) => v))).toBe(Object.prototype)
  })
  it('a "__proto__" key survives as inert own data, not as a prototype', () => {
    const result = pick(evil(), ['__proto__'])
    expect(Object.getOwnPropertyNames(result)).toContain('__proto__')
    expect(Object.getOwnPropertyDescriptor(result, '__proto__')?.value).toEqual({
      polluted: 'yes',
    })
  })
  it('no helper pollutes Object.prototype globally', () => {
    shallowMerge({}, evil())
    pick(evil(), ['__proto__'])
    omit(evil(), [])
    mapValues(evil(), (v) => v)
    expect({}.polluted).toBeUndefined()
  })
})

describe('getPath traversal safety (pinned)', () => {
  it('reads own properties only — inherited keys are not reachable', () => {
    expect(getPath({}, 'toString', 'fb')).toBe('fb')
    const obj = Object.create({ inherited: 'x' })
    obj.own = 'y'
    expect(getPath(obj, 'inherited', 'fb')).toBe('fb')
    expect(getPath(obj, 'own')).toBe('y')
  })
  it('cannot climb out of the input via __proto__ or constructor', () => {
    // Bare bracket access would hand the caller a write handle to Object.prototype.
    expect(getPath({}, '__proto__.constructor.name', 'fb')).toBe('fb')
    expect(getPath({ a: 1 }, 'constructor.prototype', 'fb')).toBe('fb')
  })
  it('indexes into arrays with numeric segments', () => {
    expect(getPath({ items: [{ name: 'Ada' }] }, 'items.0.name')).toBe('Ada')
    expect(getPath({ items: [] }, 'items.0.name', 'fb')).toBe('fb')
    // Own but non-enumerable: enumerability is deliberately NOT required.
    expect(getPath({ items: [1, 2] }, 'items.length')).toBe(2)
  })
  it('returns the fallback for an empty path or a nullish root', () => {
    expect(getPath({ a: 1 }, '', 'fb')).toBe('fb')
    expect(getPath(null, 'a.b', 'fb')).toBe('fb')
    expect(getPath(undefined, 'a', 'fb')).toBe('fb')
  })
})

describe('own enumerable property fidelity (cross-cutting — pinned)', () => {
  // A utility belt whose members disagree about what counts as "a property" is a bug
  // generator: pick using hasOwnProperty would copy non-enumerables that omit drops,
  // and Object.assign would carry symbols that mapValues discards.
  const withHidden = () => {
    const obj = { shown: 2 }
    Object.defineProperty(obj, 'hidden', { value: 1, enumerable: false })
    return obj
  }

  it('non-enumerable own props are never copied, by any helper', () => {
    expect(pick(withHidden(), ['hidden', 'shown'])).toEqual({ shown: 2 })
    expect(Object.keys(omit(withHidden(), []))).toEqual(['shown'])
    expect(Object.keys(mapValues(withHidden(), (v) => v))).toEqual(['shown'])
    expect(Object.keys(shallowMerge(withHidden()))).toEqual(['shown'])
  })
  it('symbol keys are dropped, by every helper', () => {
    const tag = Symbol('tag')
    const src = { [tag]: 'sym', a: 1 }
    expect(shallowMerge(src)[tag]).toBeUndefined()
    expect(omit(src, [])[tag]).toBeUndefined()
    expect(mapValues(src, (v) => v)[tag]).toBeUndefined()
    expect(Object.getOwnPropertySymbols(shallowMerge(src))).toEqual([])
  })
})
