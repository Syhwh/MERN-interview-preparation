/**
 * Accessor & field decorators (TC39 stage-3) — @clamp and @defaultValue.
 * See README.md for the full contract.
 */

export function clamp(min: number, max: number) {
  const toRange = (value: number): number => Math.min(max, Math.max(min, value))

  return function <This>(
    target: ClassAccessorDecoratorTarget<This, number>,
    context: ClassAccessorDecoratorContext<This, number>,
  ): ClassAccessorDecoratorResult<This, number> {
    void context
    return {
      get(this: This): number {
        return target.get.call(this)
      },
      set(this: This, value: number): void {
        target.set.call(this, toRange(value))
      },
      // Clamp the initial value too, so an out-of-range initializer is corrected.
      init(this: This, value: number): number {
        return toRange(value)
      },
    }
  }
}

export function defaultValue<T>(value: T) {
  return function <This>(
    target: undefined,
    context: ClassFieldDecoratorContext<This, T>,
  ): (this: This, initial: T) => T {
    void target
    void context
    return function (this: This, initial: T): T {
      return initial === undefined ? value : initial
    }
  }
}

export class Settings {
  @clamp(0, 100)
  accessor volume: number = 50

  @clamp(0, 100)
  accessor brightness: number = 500

  @defaultValue('dark')
  theme!: string

  @defaultValue(true)
  notifications!: boolean
}
