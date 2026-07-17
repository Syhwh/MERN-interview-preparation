/**
 * Class decorators (TC39 stage-3) — @sealed, @withVersion, @register.
 * See README.md for the full contract.
 */

/** A constructable class type. `any[]` is the standard bound for a ctor. */
export type Ctor = new (...args: any[]) => object

/** Registry the @register decorator writes into. */
export const registry = new Map<string, Ctor>()

/** Seals the class constructor and its prototype (no new members). */
export function sealed<T extends Ctor>(target: T, context: ClassDecoratorContext<T>): void {
  void target
  void context
  // TODO: implement
}

/** Adds a static readonly `version` to the class. */
export function withVersion(version: string) {
  void version
  return function <T extends Ctor>(target: T, context: ClassDecoratorContext<T>): void {
    void target
    void context
    // TODO: implement
  }
}

/** Registers the class in `map`, keyed by its name. */
export function register(map: Map<string, Ctor>) {
  void map
  return function <T extends Ctor>(target: T, context: ClassDecoratorContext<T>): void {
    void target
    void context
    // TODO: implement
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
