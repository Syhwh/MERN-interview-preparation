import { describe, expectTypeOf, it } from 'vitest'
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
  type Infer,
  type Issue,
  type Result,
  type Schema,
} from '#ex/senior/05-parse-dont-validate'

describe('Infer', () => {
  it('extracts primitive and literal schema types', () => {
    const s = str()
    expectTypeOf<Infer<typeof s>>().toEqualTypeOf<string>()

    const role = literal('admin')
    expectTypeOf<Infer<typeof role>>().toEqualTypeOf<'admin'>()

    const version = literal(2)
    expectTypeOf<Infer<typeof version>>().toEqualTypeOf<2>()
  })

  it('standalone optional infers T | undefined; nullable infers T | null', () => {
    const maybe = optional(str())
    expectTypeOf<Infer<typeof maybe>>().toEqualTypeOf<string | undefined>()

    const orNull = nullable(num())
    expectTypeOf<Infer<typeof orNull>>().toEqualTypeOf<number | null>()
  })

  it('computes the exact object type — optional(...) keys become `?` properties', () => {
    const userSchema = object({
      id: str(),
      age: optional(num()),
      role: union(literal('admin'), literal('user')),
      nickname: nullable(str()),
      active: bool(),
    })
    expectTypeOf<Infer<typeof userSchema>>().toEqualTypeOf<{
      id: string
      age?: number
      role: 'admin' | 'user'
      nickname: string | null
      active: boolean
    }>()
  })

  it('composes through nested object → array → object → union', () => {
    const payload = object({
      users: array(object({ email: str(), verified: optional(bool()) })),
      cursor: optional(union(str(), num())),
    })
    expectTypeOf<Infer<typeof payload>>().toEqualTypeOf<{
      users: { email: string; verified?: boolean }[]
      cursor?: string | number
    }>()
  })

  it('array and union infer their element/variant types', () => {
    const tags = array(str())
    expectTypeOf<Infer<typeof tags>>().toEqualTypeOf<string[]>()

    const id = union(str(), num())
    expectTypeOf<Infer<typeof id>>().toEqualTypeOf<string | number>()
  })
})

describe('Result', () => {
  it('requires narrowing `ok` before touching `value` or `issues`', () => {
    const result = str().parse('x' as unknown)
    // @ts-expect-error — `value` only exists on the ok branch; narrow first
    result.value
    // @ts-expect-error — `issues` only exists on the failure branch
    result.issues
    if (result.ok) {
      expectTypeOf(result.value).toEqualTypeOf<string>()
    } else {
      expectTypeOf(result.issues).toEqualTypeOf<Issue[]>()
    }
  })

  it('combinators return precisely-typed Schemas', () => {
    expectTypeOf(array(num()).parse([])).toEqualTypeOf<Result<number[]>>()
    expectTypeOf(nullable(bool())).toEqualTypeOf<Schema<boolean | null>>()
  })
})
