# 03 — Interfaces vs. Aliases

**Difficulty**: junior · **Time box**: 25 min · **Topics**: `interface`, `type` alias, union types, discriminated unions, narrowing

## Statement

TypeScript gives you two ways to name a type: `interface` and `type`. They overlap
for object shapes, but only a `type` alias can name a **union**. This exercise makes
you use each for the job it fits: two object shapes as interfaces, and the set of
those shapes as a union alias — then a function that tells the members apart.

The two interfaces are written for you. You model `Shape` (replace the `unknown`
placeholder) and implement `area`.

Produce exactly these types and function:

```ts
interface Circle {
  kind: 'circle'
  radius: number
}
interface Rectangle {
  kind: 'rectangle'
  width: number
  height: number
}
type Shape = Circle | Rectangle

function area(shape: Shape): number
```

## Requirements

1. **`Shape`** is a `type` alias for the union `Circle | Rectangle`. It must be a
   `type`, not an `interface`, because a union is not an object shape.
2. Both members share a literal `kind` field (`'circle'` / `'rectangle'`). That
   shared discriminant is what makes this a **discriminated union**.
3. **`area`** returns `Math.PI * radius ** 2` for a circle and `width * height`
   for a rectangle, chosen by checking `shape.kind`.

## Constraints

- No `any`. The type-level tests fail if `Shape` or a parameter is `any`.
- No type assertions (`as`) and no non-null `!`. Let the `kind` check narrow the
  type for you.
- Discriminate on `shape.kind`, not on "does this object have a `radius` field".

## Example

```ts
area({ kind: 'circle', radius: 2 }) // => 12.566… (π·2²)
area({ kind: 'rectangle', width: 3, height: 4 }) // => 12
```

## What NOT to do

- Don't try to write `Shape` as an `interface` — an interface names an object shape
  and cannot be `A | B`.
- Don't reach for `any` on `Shape` or `area`'s parameter; the `not.toBeAny()`
  guards will fail.
- Don't test for the presence of `radius`/`width` to tell shapes apart. The `kind`
  discriminant is the reliable signal and the one TypeScript narrows on.
- Don't add a cast to reach `shape.radius`. After `shape.kind === 'circle'`, the
  compiler already knows `shape` is a `Circle`.

**Feeds**: mid/11-classes-and-interfaces, mid/02-type-narrowing

## Hints

<details>
<summary>When do I use `interface` vs `type`?</summary>

Use `interface` for a named object shape you might extend or have a class implement
(`Circle`, `Rectangle`). Use a `type` alias when the type is *not* a single object
shape — a union, an intersection, a tuple, a primitive alias. `Shape` is a union, so
it must be a `type`.
</details>

<details>
<summary>What is a discriminated union?</summary>

A union whose members all carry a common field with a distinct literal value — here
`kind: 'circle'` vs `kind: 'rectangle'`. Checking that field lets the compiler narrow
the union to one member, unlocking that member's other fields.
</details>

<details>
<summary>How does `area` get at `shape.radius`?</summary>

Inside `if (shape.kind === 'circle') { … }`, TypeScript narrows `shape` to `Circle`,
so `shape.radius` is available with no cast. After that block returns, the remaining
type is `Rectangle`, so `shape.width` and `shape.height` are available.
</details>
