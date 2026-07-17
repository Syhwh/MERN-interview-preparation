/**
 * Access modifiers — an immutable Temperature value type.
 * See README.md for the full contract.
 */

/**
 * An immutable temperature. The Celsius value is a private readonly parameter
 * property; conversions are exposed as getters; mutation returns a new instance.
 */
export class Temperature {
  constructor(private readonly celsiusValue: number) {}

  /** Temperature in Celsius. */
  get celsius(): number {
    throw new Error('Not implemented')
  }

  /** Temperature in Fahrenheit. */
  get fahrenheit(): number {
    throw new Error('Not implemented')
  }

  /** Temperature in Kelvin. */
  get kelvin(): number {
    throw new Error('Not implemented')
  }

  /** A new Temperature `deltaC` degrees Celsius warmer (or cooler). */
  withDelta(deltaC: number): Temperature {
    throw new Error('Not implemented')
  }

  /** Builds a Temperature from a Fahrenheit reading. */
  static fromFahrenheit(f: number): Temperature {
    throw new Error('Not implemented')
  }

  /** Private conversion helper. */
  private toFahrenheit(c: number): number {
    throw new Error('Not implemented')
  }

  /** Rounds `value` to `digits` decimal places. Available to subclasses. */
  protected roundTo(value: number, digits: number): number {
    throw new Error('Not implemented')
  }
}

/** A Temperature that carries a label and formats itself using it. */
export class LabeledTemperature extends Temperature {
  constructor(
    celsius: number,
    protected readonly label: string,
  ) {
    super(celsius)
  }

  /** e.g. `"Oven: 220°C"` — uses the protected `roundTo` from the base. */
  describe(): string {
    throw new Error('Not implemented')
  }
}
