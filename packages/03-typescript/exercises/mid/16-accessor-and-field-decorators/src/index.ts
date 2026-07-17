/**
 * Accessor & field decorators (TC39 stage-3) — @clamp and @defaultValue.
 * See README.md for the full contract.
 *
 * The `Settings` class is given; your job is the two decorators.
 */

/** Auto-accessor decorator: clamps assigned (and initial) values to [min, max]. */
export function clamp(min: number, max: number) {
  void min
  void max
  return function <This>(
    target: ClassAccessorDecoratorTarget<This, number>,
    context: ClassAccessorDecoratorContext<This, number>,
  ): void {
    void target
    void context
    // TODO: implement
  }
}

/** Field decorator: supplies `value` when the field is initialised as `undefined`. */
export function defaultValue<T>(value: T) {
  void value
  return function <This>(
    target: undefined,
    context: ClassFieldDecoratorContext<This, T>,
  ): void {
    void target
    void context
    // TODO: implement
  }
}

export class Settings {
  @clamp(0, 100)
  accessor volume: number = 50

  @clamp(0, 100)
  accessor brightness: number = 500 // initial value is out of range on purpose

  @defaultValue('dark')
  theme!: string

  @defaultValue(true)
  notifications!: boolean
}
