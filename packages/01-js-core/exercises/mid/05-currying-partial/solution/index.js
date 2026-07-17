/**
 * Returns a curried version of `fn`. Arity is taken from `fn.length`. Arguments are
 * collected across calls until at least `arity` are gathered, then `fn` is invoked.
 */
export function curry(fn) {
  const arity = fn.length

  function collect(gathered) {
    if (gathered.length >= arity) {
      return fn(...gathered)
    }
    // Each partial call returns a fresh function; `gathered` is captured per-branch,
    // so independent applications never share the same accumulator.
    return (...next) => collect([...gathered, ...next])
  }

  return collect([])
}

/**
 * Returns a function that calls `fn` with `preset` args bound to the front, followed by
 * the later-supplied arguments.
 */
export function partial(fn, ...preset) {
  return (...later) => fn(...preset, ...later)
}

/**
 * Returns a function that calls `fn` with the later-supplied arguments first, followed
 * by the `preset` args at the end.
 */
export function partialRight(fn, ...preset) {
  return (...later) => fn(...later, ...preset)
}
