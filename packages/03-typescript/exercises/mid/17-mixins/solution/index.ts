/**
 * Mixins — the TypeScript mixin pattern.
 * See README.md for the full contract.
 */

export type Constructor<T = object> = new (...args: any[]) => T

export function Timestamped<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    readonly createdAt: Date = new Date()

    age(now: Date = new Date()): number {
      return now.getTime() - this.createdAt.getTime()
    }
  }
}

export function Serializable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    toJSON(): string {
      return JSON.stringify({ ...this })
    }
  }
}

export class Entity {
  constructor(public id: string) {}
}

export const TimestampedEntity = Timestamped(Entity)
export const SerializableEntity = Serializable(Entity)
export const FullEntity = Serializable(Timestamped(Entity))
export type FullEntity = InstanceType<typeof FullEntity>
