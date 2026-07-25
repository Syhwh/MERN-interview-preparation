# Assessment 04 — One-Shot Gate

**Time box:** 30 minutes  
**Topics:** closures, factory independence, encapsulated state, Boolean coercion,
cached results, `this` and argument forwarding, reentrancy

## Rules

- Implement the assessment without importing the exercise 04 solution.
- No external libraries.
- Do not modify the evaluator tests.
- You may run the tests and TypeScript checker as often as needed.
- If you request a hint, record it when evaluating independent mastery.

## Task

Implement `createOneShotGate(fn, initialEnabled = false)` in `src/index.ts`.

The factory returns an object with these methods:

- `run(...args)`
- `enable()`
- `disable()`
- `toggle()`
- `enabled()`
- `attempted()`

## Contract

1. `initialEnabled` is coerced once with `Boolean(...)` and stored as private state.
2. `enable()` stores and returns `true`.
3. `disable()` stores and returns `false`.
4. `toggle()` flips and returns the enabled state.
5. `enabled()` returns the current enabled state.
6. `attempted()` reports whether `fn` has ever been attempted.
7. Calling `run` while disabled and before any attempt returns `undefined` without
   invoking or consuming the one permitted attempt.
8. The first enabled call to `run` makes exactly one attempt to invoke `fn`. It forwards
   every argument and the call-site `this` value.
9. The attempt flag is set before `fn` executes. Reentrant calls cannot invoke `fn`
   again, and a thrown first attempt is never retried.
10. A successful first result is cached, including `undefined` and object identity.
11. After the first attempt, every `run` returns the cached result and ignores later
    arguments, receivers, and enabled-state changes. If the first attempt threw, later
    calls return `undefined`.
12. Every factory call owns independent private state. The returned object exposes only
    the six documented methods as own enumerable properties.

## Example

```ts
const gate = createOneShotGate((name: string) => `Hello, ${name}`, 1)

gate.enabled() // true
gate.attempted() // false
gate.run('Ada') // 'Hello, Ada'
gate.run('Grace') // 'Hello, Ada'
gate.attempted() // true
```

## Run

```bash
./node_modules/.bin/vitest run packages/01-js-core/JSCORE-assessments/mid/04-closures --maxWorkers=1 --no-file-parallelism
./node_modules/.bin/tsc --noEmit -p packages/01-js-core/JSCORE-assessments/mid/04-closures/tsconfig.json
```
