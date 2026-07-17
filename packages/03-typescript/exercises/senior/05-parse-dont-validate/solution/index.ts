/**
 * Parse, don't validate — a miniature zod.
 * See README.md for the full contract.
 */

/** Where the problem is (`path`) and what went wrong (`message`). */
export type Issue = {
  path: (string | number)[]
  message: string
}

/** Parsing never throws — it always returns a `Result`. */
export type Result<T> = { ok: true; value: T } | { ok: false; issues: Issue[] }

/** A schema parses `unknown` input into a `T`, reporting every issue found. */
export interface Schema<T> {
  parse(input: unknown): Result<T>
}

/**
 * What `optional()` returns. The `optional: true` marker exists at BOTH levels:
 * the type level (so `object`'s output type can make the property optional)
 * and the runtime level (so `object`'s parser can allow the key to be absent).
 */
export interface OptionalSchema<T> extends Schema<T | undefined> {
  readonly optional: true
}

/**
 * Extract the parsed TypeScript type from a schema value. Schemas carry their
 * output type structurally (in `parse`'s return type), so plain inference
 * suffices — including for `OptionalSchema<T>`, which is a `Schema<T | undefined>`.
 */
export type Infer<S> = S extends Schema<infer T> ? T : never

type Shape = Record<string, Schema<unknown>>

/** Flatten an intersection into one object type, preserving `?` modifiers. */
type Simplify<T> = { [K in keyof T]: T[K] } & {}

/**
 * Split the shape's keys by the `optional: true` marker. Optional keys get a
 * real `?` modifier with `undefined` removed from the value side — under
 * `exactOptionalPropertyTypes` that is `key?: T`, not `key: T | undefined`.
 */
type ObjectOutput<S extends Shape> = Simplify<
  {
    [K in keyof S as S[K] extends OptionalSchema<unknown> ? never : K]: Infer<S[K]>
  } & {
    [K in keyof S as S[K] extends OptionalSchema<unknown> ? K : never]?: Exclude<
      Infer<S[K]>,
      undefined
    >
  }
>

const ok = <T>(value: T): Result<T> => ({ ok: true, value })
const fail = <T>(issues: Issue[]): Result<T> => ({ ok: false, issues })
const rootIssue = <T>(message: string): Result<T> =>
  fail([{ path: [], message }])

/** Human-readable tag for error messages. */
function describe(input: unknown): string {
  if (input === null) return 'null'
  if (Array.isArray(input)) return 'array'
  if (typeof input === 'number' && Number.isNaN(input)) return 'NaN'
  return typeof input
}

export function str(): Schema<string> {
  return {
    parse: (input) =>
      typeof input === 'string'
        ? ok(input)
        : rootIssue(`expected string, received ${describe(input)}`),
  }
}

export function num(): Schema<number> {
  return {
    // NaN is a `number` to typeof but never valid parsed data.
    parse: (input) =>
      typeof input === 'number' && !Number.isNaN(input)
        ? ok(input)
        : rootIssue(`expected number, received ${describe(input)}`),
  }
}

export function bool(): Schema<boolean> {
  return {
    parse: (input) =>
      typeof input === 'boolean'
        ? ok(input)
        : rootIssue(`expected boolean, received ${describe(input)}`),
  }
}

export function literal<V extends string | number | boolean | null | undefined>(
  value: V,
): Schema<V> {
  const expected = JSON.stringify(value) ?? String(value)
  return {
    parse: (input) =>
      input === value
        ? ok(value)
        : rootIssue(`expected ${expected}, received ${describe(input)}`),
  }
}

export function optional<T>(schema: Schema<T>): OptionalSchema<T> {
  return {
    optional: true,
    parse: (input) => (input === undefined ? ok(undefined) : schema.parse(input)),
  }
}

export function nullable<T>(schema: Schema<T>): Schema<T | null> {
  return {
    parse: (input) => (input === null ? ok(null) : schema.parse(input)),
  }
}

function isOptional(schema: Schema<unknown>): schema is OptionalSchema<unknown> {
  return (schema as Partial<OptionalSchema<unknown>>).optional === true
}

export function object<S extends Shape>(shape: S): Schema<ObjectOutput<S>> {
  return {
    parse(input) {
      if (typeof input !== 'object' || input === null || Array.isArray(input)) {
        return rootIssue(`expected object, received ${describe(input)}`)
      }
      const record = input as Record<string, unknown>
      const output: Record<string, unknown> = {}
      const issues: Issue[] = []

      for (const key of Object.keys(shape)) {
        const schema = shape[key]
        if (schema === undefined) continue // noUncheckedIndexedAccess guard

        if (!Object.hasOwn(record, key)) {
          if (!isOptional(schema)) issues.push({ path: [key], message: 'required' })
          continue
        }

        const result = schema.parse(record[key])
        if (!result.ok) {
          // Prefix at this layer only — nested layers already prefixed theirs.
          for (const issue of result.issues) {
            issues.push({ path: [key, ...issue.path], message: issue.message })
          }
        } else if (!(result.value === undefined && isOptional(schema))) {
          // Optional properties stay ABSENT rather than `key: undefined`,
          // matching the `key?: T` output type under exactOptionalPropertyTypes.
          output[key] = result.value
        }
      }

      // Only shape keys were copied, so unknown input keys are stripped.
      return issues.length > 0 ? fail(issues) : ok(output as ObjectOutput<S>)
    },
  }
}

export function array<T>(schema: Schema<T>): Schema<T[]> {
  return {
    parse(input) {
      if (!Array.isArray(input)) {
        return rootIssue(`expected array, received ${describe(input)}`)
      }
      const output: T[] = []
      const issues: Issue[] = []
      input.forEach((element: unknown, index) => {
        const result = schema.parse(element)
        if (result.ok) {
          output.push(result.value)
        } else {
          for (const issue of result.issues) {
            issues.push({ path: [index, ...issue.path], message: issue.message })
          }
        }
      })
      return issues.length > 0 ? fail(issues) : ok(output)
    },
  }
}

export function union<Ts extends unknown[]>(
  ...schemas: { [K in keyof Ts]: Schema<Ts[K]> }
): Schema<Ts[number]> {
  return {
    parse(input) {
      const issues: Issue[] = []
      for (const schema of schemas) {
        const result = schema.parse(input)
        if (result.ok) return result
        issues.push(...result.issues)
      }
      return fail(issues)
    },
  }
}
