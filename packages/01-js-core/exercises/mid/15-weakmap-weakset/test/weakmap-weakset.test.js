import { describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import {
  createPrivateStore,
  createVisitedTracker,
  memoizeByObject,
} from '../src/index.js'

describe('createPrivateStore', () => {
  describe('correctness', () => {
    it('associates data with an object and reports presence', () => {
      const store = createPrivateStore()
      const obj = { id: 1 }
      expect(store.has(obj)).toBe(false)
      store.set(obj, { token: 'abc' })
      expect(store.has(obj)).toBe(true)
      expect(store.get(obj)).toEqual({ token: 'abc' })
    })

    it('get/has on an unstored object return undefined/false', () => {
      const store = createPrivateStore()
      expect(store.get({})).toBeUndefined()
      expect(store.has({})).toBe(false)
    })

    it('overwriting a key replaces its data', () => {
      const store = createPrivateStore()
      const obj = {}
      store.set(obj, 'first')
      store.set(obj, 'second')
      expect(store.get(obj)).toBe('second')
    })
  })

  describe('defined behavior for tricky keys', () => {
    it('keeps distinct objects independent (identity, not structure)', () => {
      const store = createPrivateStore()
      const a = { id: 1 }
      const b = { id: 1 }
      store.set(a, 'data-a')
      store.set(b, 'data-b')
      expect(store.get(a)).toBe('data-a')
      expect(store.get(b)).toBe('data-b')
      expect(store.has({ id: 1 })).toBe(false)
    })

    it('accepts functions and arrays as keys (they are objects)', () => {
      const store = createPrivateStore()
      const fnKey = () => {}
      const arrKey = []
      store.set(fnKey, 'fn-data')
      store.set(arrKey, 'arr-data')
      expect(store.get(fnKey)).toBe('fn-data')
      expect(store.get(arrKey)).toBe('arr-data')
    })

    it('stores a falsy payload faithfully', () => {
      const store = createPrivateStore()
      const obj = {}
      store.set(obj, undefined)
      expect(store.has(obj)).toBe(true)
      expect(store.get(obj)).toBeUndefined()
    })
  })

  describe('input validation', () => {
    it('rejects primitive keys with a TypeError on every method', () => {
      const store = createPrivateStore()
      for (const bad of [1, 'str', true, null, undefined, Symbol('s'), 10n]) {
        expect(() => store.set(bad, 'x')).toThrow(TypeError)
        expect(() => store.get(bad)).toThrow(TypeError)
        expect(() => store.has(bad)).toThrow(TypeError)
      }
    })
  })
})

describe('memoizeByObject', () => {
  describe('correctness', () => {
    it('caches per object identity — fn runs once per object', () => {
      const fn = vi.fn((obj) => obj.id * 2)
      const memoized = memoizeByObject(fn)
      const obj = { id: 5 }
      expect(memoized(obj)).toBe(10)
      expect(memoized(obj)).toBe(10)
      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('computes separately for distinct objects', () => {
      const fn = vi.fn((obj) => obj.id * 2)
      const memoized = memoizeByObject(fn)
      expect(memoized({ id: 1 })).toBe(2)
      expect(memoized({ id: 2 })).toBe(4)
      expect(fn).toHaveBeenCalledTimes(2)
    })
  })

  describe('anti-pattern trap: falsy results must still be cache hits', () => {
    it.each([
      ['undefined', undefined],
      ['null', null],
      ['zero', 0],
      ['false', false],
      ['empty string', ''],
      ['NaN', Number.NaN],
    ])('treats a cached %s result as a hit (uses has, not truthiness)', (_label, value) => {
      const fn = vi.fn(() => value)
      const memoized = memoizeByObject(fn)
      const obj = {}
      const first = memoized(obj)
      const second = memoized(obj)
      expect(second).toBe(first)
      expect(fn).toHaveBeenCalledTimes(1)
    })
  })

  describe('input validation', () => {
    it('rejects primitive arguments with a TypeError', () => {
      const memoized = memoizeByObject((x) => x)
      for (const bad of [42, 'str', true, null, undefined, Symbol('s'), 10n]) {
        expect(() => memoized(bad)).toThrow(TypeError)
      }
    })
  })

  describe('purity', () => {
    it('does not mutate the object argument (frozen argument still memoizes)', () => {
      const fn = vi.fn((obj) => obj.id * 3)
      const memoized = memoizeByObject(fn)
      const obj = deepFreeze({ id: 4 })
      expect(memoized(obj)).toBe(12)
      expect(memoized(obj)).toBe(12)
      expect(fn).toHaveBeenCalledTimes(1)
    })
  })
})

describe('createVisitedTracker', () => {
  describe('correctness', () => {
    it('records and reports objects by identity', () => {
      const tracker = createVisitedTracker()
      const node = {}
      expect(tracker.wasVisited(node)).toBe(false)
      tracker.markVisited(node)
      expect(tracker.wasVisited(node)).toBe(true)
      expect(tracker.wasVisited({})).toBe(false)
    })

    it('marking the same object twice is idempotent', () => {
      const tracker = createVisitedTracker()
      const node = {}
      tracker.markVisited(node)
      tracker.markVisited(node)
      expect(tracker.wasVisited(node)).toBe(true)
    })
  })

  describe('input validation', () => {
    it('rejects primitive arguments with a TypeError', () => {
      const tracker = createVisitedTracker()
      for (const bad of [0, 'x', true, null, undefined, Symbol('s'), 10n]) {
        expect(() => tracker.markVisited(bad)).toThrow(TypeError)
        expect(() => tracker.wasVisited(bad)).toThrow(TypeError)
      }
    })
  })
})

describe('encapsulation & independent-instance state', () => {
  it('the backing weak collection is not exposed on the returned API', () => {
    const store = createPrivateStore()
    expect(Object.keys(store).sort()).toEqual(['get', 'has', 'set'])
    for (const value of Object.values(store)) {
      expect(value).not.toBeInstanceOf(WeakMap)
      expect(value).not.toBeInstanceOf(WeakSet)
    }
  })

  it('two private stores hold independent state', () => {
    const a = createPrivateStore()
    const b = createPrivateStore()
    const obj = {}
    a.set(obj, 'in-a')
    expect(a.has(obj)).toBe(true)
    expect(b.has(obj)).toBe(false)
  })

  it('two memoizers hold independent caches', () => {
    const fnA = vi.fn(() => 'A')
    const fnB = vi.fn(() => 'B')
    const memoA = memoizeByObject(fnA)
    const memoB = memoizeByObject(fnB)
    const obj = {}
    expect(memoA(obj)).toBe('A')
    expect(memoB(obj)).toBe('B')
    expect(fnA).toHaveBeenCalledTimes(1)
    expect(fnB).toHaveBeenCalledTimes(1)
  })

  it('two trackers hold independent visited sets', () => {
    const a = createVisitedTracker()
    const b = createVisitedTracker()
    const node = {}
    a.markVisited(node)
    expect(a.wasVisited(node)).toBe(true)
    expect(b.wasVisited(node)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Weak retention (gc probe)
// ---------------------------------------------------------------------------
// The defining property of WeakMap/WeakSet is that an entry does NOT keep its
// key object alive. A Map/Set-backed impostor passes every identity/validation
// test above yet pins every key forever — the exact leak this exercise exists
// to prevent. Observing reclamation needs a forced GC, so this probe runs only
// when the engine exposes one (`node --expose-gc` / NODE_OPTIONS=--expose-gc)
// and skips LOUDLY otherwise.
describe('weak retention (gc probe)', () => {
  const hasGc = typeof globalThis.gc === 'function'

  if (!hasGc) {
    it.skip('skipped: run with --expose-gc to verify weak retention', () => {})
    return
  }

  // Generous ceiling for slow CI; the poll loop below finishes in well under
  // a second either way, so this can never hang.
  const PROBE_TIMEOUT_MS = 15_000

  /**
   * Allocate the probe key inside a helper frame and hand it to `use`. When
   * this function returns, no strong reference to the key survives on the
   * test's own stack frame — only whatever `use` stored is left to pin it.
   */
  function seedKey(use) {
    use({ probe: 'gc-canary' })
  }

  /**
   * Bounded gc/poll loop: force a collection, yield a macrotask so
   * FinalizationRegistry callbacks can run, re-check. At most `rounds`
   * iterations regardless of outcome — the test never spins forever.
   */
  async function gcUntil(didFinalize, rounds = 50) {
    for (let round = 0; round < rounds && !didFinalize(); round += 1) {
      globalThis.gc()
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    return didFinalize()
  }

  it(
    'createPrivateStore does not keep its keys alive (a Map-backed store would)',
    async () => {
      let finalized = false
      const registry = new FinalizationRegistry(() => {
        finalized = true
      })
      const store = createPrivateStore()
      seedKey((key) => {
        registry.register(key, 'private-store-key')
        store.set(key, { secret: 'payload' })
      })
      expect(await gcUntil(() => finalized)).toBe(true)
    },
    PROBE_TIMEOUT_MS,
  )

  it(
    'memoizeByObject does not keep cached arguments alive',
    async () => {
      let finalized = false
      const registry = new FinalizationRegistry(() => {
        finalized = true
      })
      const memoized = memoizeByObject(() => 'cached-result')
      seedKey((key) => {
        registry.register(key, 'memo-key')
        expect(memoized(key)).toBe('cached-result')
      })
      expect(await gcUntil(() => finalized)).toBe(true)
    },
    PROBE_TIMEOUT_MS,
  )

  it(
    'createVisitedTracker does not keep visited objects alive',
    async () => {
      let finalized = false
      const registry = new FinalizationRegistry(() => {
        finalized = true
      })
      const tracker = createVisitedTracker()
      seedKey((key) => {
        registry.register(key, 'visited-node')
        tracker.markVisited(key)
        expect(tracker.wasVisited(key)).toBe(true)
      })
      expect(await gcUntil(() => finalized)).toBe(true)
    },
    PROBE_TIMEOUT_MS,
  )
})
