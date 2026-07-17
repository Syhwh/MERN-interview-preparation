import { describe, expect, it } from 'vitest'
import {
  array,
  bool,
  literal,
  nullable,
  num,
  object,
  optional,
  str,
  union,
  type Issue,
  type Result,
} from '#ex/senior/05-parse-dont-validate'

function unwrapValue<T>(result: Result<T>): T {
  if (!result.ok) {
    throw new Error(`expected ok, got issues: ${JSON.stringify(result.issues)}`)
  }
  return result.value
}

function unwrapIssues(result: Result<unknown>): Issue[] {
  if (result.ok) throw new Error('expected a failing parse')
  return result.issues
}

describe('parse-dont-validate — normal cases', () => {
  it('parses matching primitives', () => {
    expect(unwrapValue(str().parse('hello'))).toBe('hello')
    expect(unwrapValue(num().parse(3.5))).toBe(3.5)
    expect(unwrapValue(num().parse(0))).toBe(0)
    expect(unwrapValue(bool().parse(false))).toBe(false)
  })

  it('rejects mismatched primitives with a single root issue', () => {
    for (const result of [str().parse(42), num().parse('42'), bool().parse(0)]) {
      const issues = unwrapIssues(result)
      expect(issues).toHaveLength(1)
      expect(issues[0]?.path).toEqual([])
      expect(typeof issues[0]?.message).toBe('string')
      expect(issues[0]?.message.length).toBeGreaterThan(0)
    }
  })

  it('literal accepts exactly its value', () => {
    expect(unwrapValue(literal('admin').parse('admin'))).toBe('admin')
    expect(unwrapValue(literal(2).parse(2))).toBe(2)
    expect(unwrapIssues(literal('admin').parse('user'))).toHaveLength(1)
    expect(unwrapIssues(literal(2).parse('2'))).toHaveLength(1)
  })

  it('optional passes undefined through and delegates otherwise', () => {
    const maybeStr = optional(str())
    expect(unwrapValue(maybeStr.parse(undefined))).toBeUndefined()
    expect(unwrapValue(maybeStr.parse('x'))).toBe('x')
    expect(unwrapIssues(maybeStr.parse(3))).toHaveLength(1)
  })

  it('nullable passes null through and delegates otherwise', () => {
    const nullableNum = nullable(num())
    expect(unwrapValue(nullableNum.parse(null))).toBeNull()
    expect(unwrapValue(nullableNum.parse(7))).toBe(7)
    expect(unwrapIssues(nullableNum.parse(undefined))).toHaveLength(1)
  })

  it('object parses a matching shape and strips unknown keys', () => {
    const schema = object({ id: str(), count: num() })
    const value = unwrapValue(
      schema.parse({ id: 'a1', count: 2, extra: 'gone', debug: true }),
    )
    expect(value).toStrictEqual({ id: 'a1', count: 2 })
  })

  it('array parses every element', () => {
    expect(unwrapValue(array(num()).parse([1, 2, 3]))).toEqual([1, 2, 3])
    expect(unwrapValue(array(str()).parse([]))).toEqual([])
  })

  it('union returns the first successful variant', () => {
    const schema = union(str(), num())
    expect(unwrapValue(schema.parse('x'))).toBe('x')
    expect(unwrapValue(schema.parse(4))).toBe(4)
  })

  it('never throws — the only failure channel is { ok: false }', () => {
    const schema = object({ users: array(object({ email: str() })) })
    const hostileInputs: unknown[] = [
      undefined,
      null,
      Symbol('s'),
      () => {},
      { users: 'nope' },
      { users: [null, 1, Symbol('x')] },
      [],
      new Date(),
    ]
    for (const input of hostileInputs) {
      expect(() => schema.parse(input)).not.toThrow()
      expect(schema.parse(input).ok).toBe(false)
    }
  })
})

describe('parse-dont-validate — edge cases', () => {
  it('num() rejects NaN', () => {
    const issues = unwrapIssues(num().parse(NaN))
    expect(issues).toHaveLength(1)
    expect(issues[0]?.path).toEqual([])
  })

  it('object rejects null, arrays, and primitives with one root issue', () => {
    const schema = object({ id: str() })
    for (const input of [null, [], 'str', 12]) {
      const issues = unwrapIssues(schema.parse(input))
      expect(issues).toHaveLength(1)
      expect(issues[0]?.path).toEqual([])
    }
  })

  it('reports every missing required key at its own path', () => {
    const schema = object({ id: str(), name: str(), age: num() })
    const issues = unwrapIssues(schema.parse({ name: 'ada' }))
    expect(issues.map((i) => i.path)).toEqual([['id'], ['age']])
  })

  it('optional keys may be absent or explicitly undefined — and stay absent', () => {
    const schema = object({ id: str(), age: optional(num()) })
    expect(unwrapValue(schema.parse({ id: 'a' }))).toStrictEqual({ id: 'a' })
    expect(
      unwrapValue(schema.parse({ id: 'a', age: undefined })),
    ).toStrictEqual({ id: 'a' })
    expect(unwrapValue(schema.parse({ id: 'a', age: 30 }))).toStrictEqual({
      id: 'a',
      age: 30,
    })
  })

  it('a required key explicitly set to undefined still fails at that path', () => {
    const schema = object({ id: str() })
    const issues = unwrapIssues(schema.parse({ id: undefined }))
    expect(issues).toHaveLength(1)
    expect(issues[0]?.path).toEqual(['id'])
  })

  it('collects ALL issues instead of failing fast', () => {
    const schema = object({ id: str(), age: num(), active: bool() })
    const issues = unwrapIssues(schema.parse({ id: 42, age: 'old' }))
    expect(issues.map((i) => i.path)).toEqual([['id'], ['age'], ['active']])
  })

  it('builds precise deep paths across object → array → object', () => {
    const schema = object({
      users: array(object({ email: str() })),
    })
    const issues = unwrapIssues(
      schema.parse({
        users: [{ email: 'a@x.io' }, { email: 'b@x.io' }, { email: 42 }],
      }),
    )
    expect(issues).toHaveLength(1)
    expect(issues[0]?.path).toEqual(['users', 2, 'email'])
  })

  it('array reports each failing element index', () => {
    const issues = unwrapIssues(array(num()).parse([1, 'x', 3, NaN]))
    expect(issues.map((i) => i.path)).toEqual([[1], [3]])
  })

  it('union aggregates issues from every failed variant, in variant order', () => {
    const schema = union(object({ a: str() }), num())
    const issues = unwrapIssues(schema.parse({}))
    expect(issues.map((i) => i.path)).toEqual([['a'], []])
  })

  it('object({}) accepts anything object-shaped and returns {}', () => {
    expect(unwrapValue(object({}).parse({ extra: 1 }))).toStrictEqual({})
  })

  it('issue paths are independent arrays (no shared mutable state)', () => {
    const schema = object({ a: str(), b: str() })
    const issues = unwrapIssues(schema.parse({}))
    expect(issues).toHaveLength(2)
    issues[0]?.path.push('mutated')
    expect(issues[1]?.path).toEqual(['b'])
  })
})
