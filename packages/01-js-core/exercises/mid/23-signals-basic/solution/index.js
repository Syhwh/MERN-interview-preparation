/**
 * A minimal push-based reactive core with automatic dependency tracking.
 * See README.md for the contract and SOLUTION.md for the design + limitations.
 */

/**
 * The observer whose function is currently running. Any signal/computed READ
 * while this is non-null subscribes that observer. A stack is unnecessary here
 * because we save/restore the previous observer around every run (see `run`).
 * @type {{ deps: Set<Set<any>>, notify: () => void } | null}
 */
let currentObserver = null

/** Subscribe the active observer (if any) to a source's subscriber set. */
function subscribe(subscribers) {
  if (currentObserver) {
    subscribers.add(currentObserver)
    // Remember the reverse link so we can unsubscribe on the next run.
    currentObserver.deps.add(subscribers)
  }
}

/** Detach an observer from every source it was subscribed to. */
function unsubscribeAll(observer) {
  for (const subscribers of observer.deps) subscribers.delete(observer)
  observer.deps.clear()
}

/**
 * Run `fn` with `observer` as the active dependency collector. Old
 * subscriptions are dropped first so dependencies are recollected each run.
 */
function run(observer, fn) {
  unsubscribeAll(observer)
  const previous = currentObserver
  currentObserver = observer
  try {
    return fn()
  } finally {
    currentObserver = previous
  }
}

export function signal(initial) {
  let value = initial
  /** @type {Set<{ deps: Set<Set<any>>, notify: () => void }>} */
  const subscribers = new Set()

  return {
    get() {
      subscribe(subscribers)
      return value
    },
    set(next) {
      const nextValue = typeof next === 'function' ? next(value) : next
      // Object.is short-circuit: setting an equal value notifies nobody.
      if (Object.is(nextValue, value)) return
      value = nextValue
      // Snapshot: an observer may re-subscribe to us as it re-runs.
      for (const observer of [...subscribers]) observer.notify()
    },
  }
}

export function computed(fn) {
  let value
  let initialized = false
  /** @type {Set<{ deps: Set<Set<any>>, notify: () => void }>} */
  const subscribers = new Set()

  const observer = {
    deps: new Set(),
    notify() {
      const next = run(observer, fn)
      // Only propagate downstream when the derived value actually changed.
      if (!Object.is(next, value)) {
        value = next
        for (const sub of [...subscribers]) sub.notify()
      }
    },
  }

  return {
    get() {
      if (!initialized) {
        value = run(observer, fn)
        initialized = true
      }
      // Subscribe the READER (an outer effect/computed), not our own observer.
      subscribe(subscribers)
      return value
    },
  }
}

export function effect(fn) {
  const observer = {
    deps: new Set(),
    notify() {
      run(observer, fn)
    },
  }
  run(observer, fn) // run once, immediately
  return function dispose() {
    unsubscribeAll(observer)
    observer.notify = () => {} // belt-and-suspenders: stop any future re-runs
  }
}
