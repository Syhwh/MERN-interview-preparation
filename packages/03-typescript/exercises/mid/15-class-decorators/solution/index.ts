/**
 * Class decorators (TC39 stage-3) — @sealed, @withVersion, @register.
 * See README.md for the full contract.
 */

export type Ctor = new (...args: any[]) => object

export const registry = new Map<string, Ctor>()

export function sealed<T extends Ctor>(target: T, context: ClassDecoratorContext<T>): void {
  // Seal from an initializer, not synchronously: the decorator runtime still needs
  // to attach `Symbol.metadata` to the class after decorators run, and sealing the
  // constructor early would make that write throw. Initializers run after that.
  context.addInitializer(() => {
    Object.seal(target)
    Object.seal(target.prototype)
  })
}

export function withVersion(version: string) {
  return function <T extends Ctor>(target: T, context: ClassDecoratorContext<T>): void {
    void target
    // Runs after the class is defined, with `this` bound to the class itself.
    context.addInitializer(function (this: T) {
      Object.defineProperty(this, 'version', {
        value: version,
        writable: false,
        enumerable: true,
        configurable: true,
      })
    })
  }
}

export function register(map: Map<string, Ctor>) {
  return function <T extends Ctor>(target: T, context: ClassDecoratorContext<T>): void {
    map.set(String(context.name), target)
  }
}

@sealed
export class Point {
  constructor(
    public x: number,
    public y: number,
  ) {}

  distanceTo(other: Point): number {
    return Math.hypot(this.x - other.x, this.y - other.y)
  }
}

@withVersion('2.1')
export class ApiClient {
  declare static readonly version: string

  request(path: string): string {
    return `GET ${path}`
  }
}

@register(registry)
export class UserModel {
  constructor(public id: string) {}
}
