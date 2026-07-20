# 02 — Object Utils

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: objects, immutability, safe traversal, own vs inherited props

## Statement

Config objects, API payloads, and form state all need the same handful of object
operations: take a subset of keys, drop a subset, merge overrides, and read a value
buried a few levels deep without a null-check pyramid. This is that utility belt.

Implement five pure functions. None may mutate their inputs. All operate on **own
enumerable properties only** — inherited prototype properties are ignored.

## Requirements

1. `pick(obj, keys)` — a new object with only the entries whose key is in `keys` **and**
   is an own property of `obj`. Missing keys are simply skipped.
2. `omit(obj, keys)` — a new object with every own entry **except** those whose key is in
   `keys`.
3. `shallowMerge(...objs)` — a new object combining all inputs left-to-right; on a key
   collision the **later** object wins. Ignores `null`/`undefined` arguments.
4. `getPath(obj, path, fallback)` — reads a dotted `path` (e.g. `'a.b.c'`). If any segment
   along the way is missing or `null`/`undefined`, return `fallback` (default `undefined`).
5. `mapValues(obj, fn)` — a new object with the same keys, each value replaced by
   `fn(value, key)`.

## Edge cases you must handle

- `pick` with keys that don't exist on the object → skipped, not set to `undefined`.
- A nested segment being `undefined`/`null` short-circuits `getPath` to the `fallback`.
- Own-properties only: inherited keys are never picked, merged, mapped, **or traversed by
  `getPath`** — `getPath({}, 'toString')` is a miss, and `'__proto__.constructor'` must not
  climb out of the input.
- **Prototype pollution**: a source object may carry an own `__proto__` key (any
  `JSON.parse`'d request body can). Copying it with `result[key] = value` — or with
  `Object.assign`, which routes through the same `[[Set]]` path — hits the inherited
  `__proto__` setter and repoints your result's prototype. Results must keep
  `Object.prototype` and never mutate it.
- Own **enumerable** string keys only, consistently across all five: non-enumerable own
  properties and symbol keys are dropped by every helper — no function disagrees.
- Empty inputs (`{}`, empty key list, zero merge args, empty path) behave sensibly.

### Defined behavior for tricky inputs (pinned)

- **`pick`** copies a key whose own value is `undefined` (own-ness, not truthiness, decides
  inclusion): `pick({ a: undefined }, ['a'])` → `{ a: undefined }` with `'a'` present.
  Duplicate keys in the list are harmless (copied once). Inherited keys are never picked.
- **`omit`** keeps every own enumerable key not in the drop list, including own keys whose
  value is `undefined`. Inherited keys are never present in the output.
- **`shallowMerge`** returns a brand-new object (never one of the inputs), copying **own
  enumerable** properties only. A later object's **explicit `undefined`** overrides an
  earlier value (`shallowMerge({ a: 1 }, { a: undefined })` → `{ a: undefined }`). `null` /
  `undefined` *arguments* are skipped entirely; zero args → `{}`.
- **`getPath`** returns the `fallback` only when an **intermediate** segment is nullish or
  the **terminal** value is `undefined`. A terminal `null`, `0`, `false`, or `''` is a real
  value and is returned as-is. Reading through a primitive (e.g. `getPath({ a: 5 }, 'a.b')`)
  yields the `fallback`, not a throw. Every segment must be an **own** property: inherited
  members are misses (`getPath({}, 'toString')` → `fallback`), so `'__proto__.constructor'`
  cannot walk out of the input. Own-ness is required, *enumerability* is not — array and
  string `length` still read. An empty path yields the `fallback`. Numeric segments index
  arrays (`'items.0.name'`).
- **`mapValues`** preserves key insertion order and maps **own enumerable** keys only;
  `fn` receives `(value, key)`.
- **All five** return objects whose prototype is `Object.prototype`, carrying only own
  enumerable **string** keys. An own `__proto__` key in the input is copied as ordinary
  inert data, never as a prototype. Symbol keys and non-enumerable own properties are
  dropped uniformly — no helper disagrees with another about what counts as a property.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Pure — inputs treated as read-only. Shallow copies are fine (no deep clone required).

## Example

```js
pick({ a: 1, b: 2, c: 3 }, ['a', 'c'])        // { a: 1, c: 3 }
omit({ a: 1, b: 2, c: 3 }, ['b'])             // { a: 1, c: 3 }
shallowMerge({ a: 1 }, { a: 2, b: 3 }, null)  // { a: 2, b: 3 }
getPath({ a: { b: { c: 42 } } }, 'a.b.c')     // 42
getPath({ a: {} }, 'a.b.c', 'none')           // 'none'
mapValues({ x: 1, y: 2 }, (v) => v * 10)      // { x: 10, y: 20 }
```

## What a strong answer looks like

- `pick`/`omit` guard with `Object.prototype.hasOwnProperty.call(obj, key)` (or
  `Object.hasOwn`) rather than `key in obj`, so inherited keys never leak in — plus a
  `propertyIsEnumerable` check, so `pick` and `omit` can't disagree about a
  non-enumerable own property.
- Every copy goes through `Object.defineProperty` rather than `result[key] = value`, so an
  own `__proto__` key lands as inert data instead of repointing the result's prototype.
  (`Object.create(null)` results or an explicit `__proto__` skip are defensible variants —
  what matters is naming the hazard.)
- `getPath` splits the path once and walks the segments, checking own-ness at each step and
  bailing the moment a value is nullish — `?.`/`??` alone is not enough, since bracket
  access still reads through the prototype chain.
- `shallowMerge` filters nullish args instead of throwing on them, and builds a fresh
  object — never `Object.assign(objs[0], ...)`, which would mutate the caller's first
  argument.
- `mapValues` builds a fresh object from `Object.entries` — no in-place edits.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/02-object-utils` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/02-object-utils` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
