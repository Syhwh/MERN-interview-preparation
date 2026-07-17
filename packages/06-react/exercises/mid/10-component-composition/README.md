# 10 — Card & DataList (composition patterns)

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: children composition, compound/slot components, render props, generics & type inference

## Statement

Two everyday composition patterns, side by side:

- **Slots (children composition).** A `Card` container with `Card.Header`,
  `Card.Body`, and `Card.Footer` namespaced subcomponents. The consumer drops the
  slots they want, in the order they want; the `Card` just lays out its children.
- **Render props.** A generic `DataList<T>` that owns the "list vs empty" shell
  but delegates each row to a `renderItem` render prop, with `T` inferred from the
  `items` so `renderItem`'s argument is fully typed.

Implement both in `src/index.tsx`.

```ts
export function Card(props: { children: ReactNode }): ReactNode
// Card.Header / Card.Body / Card.Footer: (props: { children: ReactNode }) => ReactNode

export function DataList<T>(props: {
  items: readonly T[]
  renderItem: (item: T, index: number) => ReactNode
  empty?: ReactNode
  getKey?: (item: T, index: number) => Key
}): ReactNode
```

## Requirements

1. **Card slots.** `Card` renders its children inside a container tagged
   `data-testid="card"`. `Card.Header`, `Card.Body`, and `Card.Footer` wrap their
   children in elements tagged `data-testid="card-header"` / `"card-body"` /
   `"card-footer"` respectively.
2. **Slots are optional and order-following.** Any slot may be omitted. Slots
   render in the order the consumer composes them — `Card` does not reorder or
   require them.
3. **DataList rows.** When `items` is non-empty, call `renderItem(item, index)`
   once per item, in order, and render the results as a list.
4. **DataList empty state.** When `items` is empty, render the `empty` node (or
   nothing if `empty` was not provided). `renderItem` must not be called.
5. **Keys.** Key rows with `getKey(item, index)` when provided, otherwise the
   index.
6. **Type inference.** `T` is inferred from `items`; `renderItem`'s parameter is
   typed accordingly with no explicit annotation at the call site.

## Edge cases you must handle

- A `Card` with only one slot (or none) renders just that content.
- Slots composed in a non-default order render in that order.
- `DataList` with no items and no `empty` prop renders nothing and never calls
  `renderItem`.
- `DataList` with an `empty` prop and no items renders the fallback, no list rows.

## Constraints

- React 19. `Card` uses **children composition** (render `children`), not
  `Children.map`/`cloneElement` gymnastics.
- `DataList` is generic; do not widen `T` to `any` or annotate `renderItem`'s
  parameter at the call site.

## Example

```tsx
<Card>
  <Card.Header>Invoice #42</Card.Header>
  <Card.Body>Amount due: $120</Card.Body>
  <Card.Footer><button>Pay</button></Card.Footer>
</Card>

<DataList
  items={users}
  getKey={(u) => u.id}
  renderItem={(u) => <span>{u.name}</span>}   // u is inferred, fully typed
  empty={<p>No users yet</p>}
/>
```

## What a strong answer looks like

- Slots implemented as plain children composition — `Card` renders `{children}`;
  the subcomponents are just styled wrappers hung off `Card.X`. No `cloneElement`,
  no prop injection.
- A single generic parameter on `DataList` that flows from `items` into
  `renderItem`, so consumers get inference for free (the interview point: render
  props + generics).
- The empty branch short-circuits before mapping, so `renderItem` is never called
  with no data.
- `getKey` for stable keys, with a sensible index default — and awareness that
  index keys are a fallback, not the goal for dynamic lists.
- Understands the tradeoff between slots and render props: slots for fixed,
  declarative structure; render props for delegating *how* to render dynamic data.

## Run

- `pnpm vitest run packages/06-react/exercises/mid/10-component-composition` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/10-component-composition` verifies the reference.
