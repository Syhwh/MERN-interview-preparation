/**
 * Access modifiers — an immutable Temperature value type.
 * See README.md for the full contract.
 */

export class Temperature {
  constructor(private readonly celsiusValue: number) {}

  get celsius(): number {
    return this.celsiusValue
  }

  get fahrenheit(): number {
    return this.toFahrenheit(this.celsiusValue)
  }

  get kelvin(): number {
    return this.celsiusValue + 273.15
  }

  withDelta(deltaC: number): Temperature {
    return new Temperature(this.celsiusValue + deltaC)
  }

  static fromFahrenheit(f: number): Temperature {
    return new Temperature(((f - 32) * 5) / 9)
  }

  private toFahrenheit(c: number): number {
    return (c * 9) / 5 + 32
  }

  protected roundTo(value: number, digits: number): number {
    const factor = 10 ** digits
    return Math.round(value * factor) / factor
  }
}

export class LabeledTemperature extends Temperature {
  constructor(
    celsius: number,
    protected readonly label: string,
  ) {
    super(celsius)
  }

  describe(): string {
    return `${this.label}: ${this.roundTo(this.celsius, 1)}°C`
  }
}
