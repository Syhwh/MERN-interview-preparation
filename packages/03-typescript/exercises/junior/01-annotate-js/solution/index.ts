/**
 * Add two numbers. Parameters and the return value are all `number`.
 */
export function add(a: number, b: number): number {
  return a + b
}

/**
 * Format a user record as `"<name> (<age>)"`. The parameter's shape is read off
 * the value the caller passes: a `name` string and an `age` number.
 */
export function formatUser(user: { name: string; age: number }): string {
  return `${user.name} (${user.age})`
}

/**
 * Return the first element of the array, or `null` when it is empty. The return
 * type is the union `number | null` because both outcomes are possible.
 */
export function firstOrNull(items: number[]): number | null {
  const [first] = items
  return first ?? null
}
