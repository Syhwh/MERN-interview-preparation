# Solution notes — Card & DataList (composition patterns)

## Approach

**Card** is pure children composition. `Card` renders `{children}` inside a
`<section>`; `Card.Header/Body/Footer` are small wrappers hung off the function as
static properties (the compound-component shape). Because the parent just renders
its children, slots are optional and appear in exactly the order the consumer
writes them — there's no registry, no `cloneElement`, no reordering.

**DataList** is a render-prop list generic over `T`. It short-circuits to the
`empty` node (or `null`) when `items` is empty — so `renderItem` is never called
without data — otherwise it maps each item through `renderItem(item, index)`,
wrapping each result in a keyed `<li>`. `T` is inferred from `items`, so
`renderItem`'s parameter is typed at the call site with zero annotations.

## Key decisions & tradeoffs

- **Slots vs. render props — two tools, two jobs.** Slots (children composition)
  are for *fixed, declarative* structure the consumer fills in: a card always has
  a header/body/footer shape. Render props are for *delegating how to render
  dynamic data*: the list owns the shell and iteration, the caller owns each row.
  Using the right one keeps the API declarative where structure is known and
  flexible where content varies.
- **Children composition over `cloneElement`.** Injecting props into children via
  `Children.map`/`cloneElement` couples the parent to the child tree's shape and
  breaks with wrappers. Rendering `{children}` keeps `Card` agnostic to what's
  inside — the whole point of composition.
- **Generic `T` inferred from `items`.** A single type parameter flowing
  `items → renderItem` gives consumers full inference (`u.name` type-checks, `u.age`
  doesn't) without casts or `any`. That inference is the reason to reach for a
  render prop with a generic rather than `ReactNode` children here.
- **Empty branch before the map.** Returning `empty ?? null` up front means
  `renderItem` is only ever called with real items, and the "no data" UI is a
  single, obvious branch.
- **`getKey` with an index default.** Callers with stable ids pass `getKey`;
  index is a pragmatic default for static lists. The default is a convenience, not
  an endorsement of index keys for reorderable data.

## What interviewers probe next

- *"Slots vs. render props — when each?"* — Slots when the structure is fixed and
  the consumer supplies content declaratively; render props (or children-as-a-
  function) when the component owns behavior/data and must delegate *how* a piece
  is rendered. Render props also thread types through generics.
- *"How does `Card.Header` share state with `Card`?"* — In this exercise it
  doesn't; it's pure layout. If it needed to (selected tab, disabled state), you'd
  add a context provider in `Card` and have the slots read it — the compound-
  component pattern.
- *"Why not annotate `renderItem`'s parameter?"* — Annotating fights inference and
  invites drift from `items`. Letting `T` flow from `items` keeps one source of
  truth for the element type.
- *"Render prop vs. children-as-a-function vs. a hook?"* — All express delegation.
  A render prop/children-fn is ergonomic for "render this per item"; a hook is
  better when the logic is stateful and reused across unrelated UIs.
