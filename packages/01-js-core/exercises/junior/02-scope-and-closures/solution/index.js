/**
 * A fresh counter. Each returned function keeps its OWN private `count`, initialised to
 * `start`; calling it adds 1 and returns the new value. Two calls to `makeCounter` produce
 * two independent counters that never share state.
 *
 * `count` lives in `makeCounter`'s scope. The inner arrow function *closes over* it, so it
 * stays alive between calls — but a second `makeCounter()` call runs the body again and
 * creates a brand-new `count`, unrelated to the first.
 */
export function makeCounter(start = 0) {
  let count = start
  return () => {
    count += 1
    return count
  }
}

/**
 * Wraps `fn` so it runs at most once. The first call invokes `fn` and remembers its result;
 * every later call returns that cached result without calling `fn` again (later arguments
 * are ignored). The cached value is returned even when it is `undefined`.
 *
 * A boolean `called` flag — not `result === undefined` — decides whether to run, so a
 * genuine `undefined` return is cached correctly.
 */
export function once(fn) {
  let called = false
  let result
  return (...args) => {
    if (!called) {
      called = true
      result = fn(...args)
    }
    return result
  }
}

/**
 * An array of `count` functions. The function at position `i` returns `i` (0-based).
 *
 * The teaching point is the loop binding: because `i` is declared with `let`, each
 * iteration gets its OWN `i`, so each closure captures a different value. Declared with
 * `var`, all closures would share one `i` and every one would return `count`.
 */
export function makeIndexReporters(count) {
  const reporters = []
  for (let i = 0; i < count; i++) {
    reporters.push(() => i)
  }
  return reporters
}
