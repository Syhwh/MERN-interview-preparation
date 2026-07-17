/**
 * A glitch-free, pull-based reactive system.
 *
 * Design (see SOLUTION.md for the full write-up):
 *   - Writes MARK dependents stale and SCHEDULE affected effects — they do not
 *     eagerly recompute derivations.
 *   - Effects flush ONCE per outermost commit (end of a `set` or `batch`).
 *   - Computeds recompute LAZILY on read, gated by a three-state dirty flag.
 *
 * Node state machine:
 *   CLEAN — value is current.
 *   CHECK — a transitive source MIGHT have changed; verify sources on read.
 *   DIRTY — a direct source definitely changed; must recompute.
 */
const CLEAN = 0
const CHECK = 1
const DIRTY = 2

/** The node currently running, so its reads can be tracked as dependencies. */
let currentObserver = null
/** When true, reads do not subscribe (used by `untracked`). */
let untracking = false
/** Outstanding `batch` depth; writes defer the flush until this hits 0. */
let batchDepth = 0
/** Reentrancy guard so a write inside a flush doesn't start a nested flush. */
let flushing = false
/** Effects scheduled to (maybe) run on the next flush. A Set dedupes them. */
const pendingEffects = new Set()

/**
 * Read a source (signal or computed) for the active observer. Ensures a computed
 * is up to date first, then records the dependency edge (unless untracking).
 */
function readSource(source) {
  if (source.derive) updateIfNecessary(source)
  if (currentObserver && !untracking) {
    const sources = currentObserver.sources
    // Dedupe within a single run so repeated reads add one edge.
    if (!sources.includes(source)) {
      sources.push(source)
      source.observers.push(currentObserver)
    }
  }
  return source.value
}

/**
 * Bring a computed/effect up to date if it may be stale. On CHECK, verify each
 * source (recomputing dirty computeds lazily); a source whose value actually
 * changed will have flipped us to DIRTY, at which point we recompute.
 */
function updateIfNecessary(node) {
  if (node.state === CLEAN) return
  if (node.state === CHECK) {
    for (const source of node.sources) {
      if (source.derive) updateIfNecessary(source)
      if (node.state === DIRTY) break
    }
  }
  if (node.state === DIRTY) updateNode(node)
  else node.state = CLEAN
}

/** Recompute a node's value / re-run an effect, recollecting dependencies. */
function updateNode(node) {
  if (node.isEffect) runCleanup(node)

  // Drop last run's edges; the run below recollects them (dynamic deps).
  for (const source of node.sources) {
    const observers = source.observers
    const i = observers.indexOf(node)
    if (i !== -1) observers.splice(i, 1)
  }
  node.sources = []

  const prevObserver = currentObserver
  const prevUntracking = untracking
  currentObserver = node
  untracking = false
  try {
    const result = node.fn()
    if (node.isEffect) {
      node.cleanupFn = typeof result === 'function' ? result : null
    } else if (!node.hasValue || !Object.is(result, node.value)) {
      node.value = result
      node.hasValue = true
      // Value changed → mark dependents DIRTY. All transitively-affected effects
      // were already scheduled at write time, so no scheduling is needed here.
      for (const observer of node.observers) {
        if (observer.state < DIRTY) observer.state = DIRTY
      }
    }
  } finally {
    currentObserver = prevObserver
    untracking = prevUntracking
  }
  node.state = CLEAN
}

/** Run and clear an effect's pending cleanup, if any. */
function runCleanup(node) {
  if (node.cleanupFn) {
    const cleanup = node.cleanupFn
    node.cleanupFn = null
    cleanup()
  }
}

/**
 * Propagate staleness from a changed source. Direct dependents go DIRTY; their
 * dependents go CHECK (they only *might* change once the direct ones recompute).
 * Effects are scheduled rather than run. The `wasClean` gate ensures each subtree
 * is walked at most once per commit — the key to running effects exactly once.
 */
function markStale(node, state) {
  if (node.state < state) {
    const wasClean = node.state === CLEAN
    node.state = state
    if (node.isEffect) {
      pendingEffects.add(node)
    } else if (wasClean) {
      for (const observer of node.observers) markStale(observer, CHECK)
    }
  }
}

/** Run all scheduled effects, draining any that later scheduling adds. */
function flush() {
  if (flushing || batchDepth > 0) return
  flushing = true
  try {
    while (pendingEffects.size > 0) {
      const batchOfEffects = [...pendingEffects]
      pendingEffects.clear()
      for (const node of batchOfEffects) {
        if (node.alive && node.state !== CLEAN) updateIfNecessary(node)
      }
    }
  } finally {
    flushing = false
  }
}

export function signal(initial) {
  const node = { value: initial, observers: [] }
  return {
    get() {
      return readSource(node)
    },
    set(next) {
      const nextValue = typeof next === 'function' ? next(node.value) : next
      if (Object.is(nextValue, node.value)) return
      node.value = nextValue
      for (const observer of node.observers) markStale(observer, DIRTY)
      flush()
    },
  }
}

export function computed(fn) {
  const node = {
    fn,
    value: undefined,
    hasValue: false,
    state: DIRTY, // lazy: first read triggers the initial compute
    sources: [],
    observers: [],
    derive: true,
  }
  return {
    get() {
      return readSource(node)
    },
  }
}

export function effect(fn) {
  const node = {
    fn,
    state: DIRTY,
    sources: [],
    isEffect: true,
    alive: true,
    cleanupFn: null,
  }
  updateNode(node) // run immediately
  return function dispose() {
    if (!node.alive) return
    node.alive = false
    runCleanup(node)
    for (const source of node.sources) {
      const i = source.observers.indexOf(node)
      if (i !== -1) source.observers.splice(i, 1)
    }
    node.sources = []
    pendingEffects.delete(node)
  }
}

export function batch(fn) {
  batchDepth++
  try {
    return fn()
  } finally {
    batchDepth--
    flush()
  }
}

export function untracked(fn) {
  const prev = untracking
  untracking = true
  try {
    return fn()
  } finally {
    untracking = prev
  }
}
