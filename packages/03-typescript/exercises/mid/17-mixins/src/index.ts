/**
 * Mixins — the TypeScript mixin pattern.
 * See README.md for the full contract.
 */

/** A constructable base. `any[]` is the standard mixin constructor bound. */
export type Constructor<T = object> = new (...args: any[]) => T

/** Adds a `createdAt` timestamp and an `age(now)` helper. */
export function Timestamped<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    readonly createdAt: Date = new Date(0)

    age(now: Date = new Date()): number {
      throw new Error('Not implemented')
    }
  }
}

/** Adds a `toJSON()` that serialises the instance's own enumerable properties. */
export function Serializable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    toJSON(): string {
      throw new Error('Not implemented')
    }
  }
}

/** The base class the mixins are composed onto. */
export class Entity {
  constructor(public id: string) {}
}

export const TimestampedEntity = Timestamped(Entity)
export const SerializableEntity = Serializable(Entity)
export const FullEntity = Serializable(Timestamped(Entity))
export type FullEntity = InstanceType<typeof FullEntity>
