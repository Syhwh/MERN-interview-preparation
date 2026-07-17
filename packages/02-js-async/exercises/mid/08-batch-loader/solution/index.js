/**
 * Create a mini DataLoader. See README.md for the full contract.
 */
export function createLoader(batchFn) {
  if (typeof batchFn !== 'function') {
    throw new TypeError('createLoader expects a batch function')
  }

  /** @type {{ ids: unknown[], entries: Array<{ resolve: Function, reject: Function }> } | null} */
  let batch = null

  const dispatch = (current) => {
    Promise.resolve()
      .then(() => batchFn(current.ids))
      .then(
        (results) => {
          if (!Array.isArray(results) || results.length !== current.ids.length) {
            const got = Array.isArray(results) ? `length ${results.length}` : typeof results
            const err = new TypeError(
              `batchFn must return an array of length ${current.ids.length}, got ${got}`,
            )
            for (const entry of current.entries) entry.reject(err)
            return
          }
          current.entries.forEach((entry, i) => entry.resolve(results[i]))
        },
        (err) => {
          for (const entry of current.entries) entry.reject(err)
        },
      )
  }

  return {
    load(id) {
      return new Promise((resolve, reject) => {
        if (batch === null) {
          // Open a fresh batch and schedule its dispatch on the next microtask.
          // Every load in the current tick joins this same batch.
          batch = { ids: [], entries: [] }
          const current = batch
          queueMicrotask(() => {
            batch = null
            dispatch(current)
          })
        }
        batch.ids.push(id)
        batch.entries.push({ resolve, reject })
      })
    },
  }
}
