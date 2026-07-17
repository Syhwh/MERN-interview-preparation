/**
 * Promise combinators from scratch. Shared skeleton: one pass over the
 * iterable, capture the input index at subscription time, count pending
 * entries down to zero. `Promise.resolve(entry)` coerces plain values and
 * thenables, and guarantees asynchronous settlement even for sync inputs.
 *
 * Losers never leak: `.then(onFulfilled, onRejected)` attaches a rejection
 * handler to EVERY entry, so a rejection that arrives after the combinator
 * has settled is still "handled" and cannot trigger unhandledRejection —
 * it just hits a resolve/reject that is already a no-op.
 */

export function all(iterable) {
  return new Promise((resolve, reject) => {
    const values = []
    let pending = 0
    let index = 0
    for (const entry of iterable) {
      const i = index++ // captured per entry: settlement order can't scramble slots
      pending++
      Promise.resolve(entry).then((value) => {
        values[i] = value
        if (--pending === 0) resolve(values)
      }, reject) // fail-fast: first rejection settles us; later ones are no-ops
    }
    if (index === 0) resolve(values) // all([]) is vacuously fulfilled
  })
}

export function allSettled(iterable) {
  return new Promise((resolve) => {
    const outcomes = []
    let pending = 0
    let index = 0
    const record = (i, outcome) => {
      outcomes[i] = outcome
      if (--pending === 0) resolve(outcomes)
    }
    for (const entry of iterable) {
      const i = index++
      pending++
      Promise.resolve(entry).then(
        (value) => record(i, { status: 'fulfilled', value }),
        (reason) => record(i, { status: 'rejected', reason }),
      )
    }
    if (index === 0) resolve(outcomes)
  })
}

export function any(iterable) {
  return new Promise((resolve, reject) => {
    const errors = []
    let pending = 0
    let index = 0
    const rejectAll = () => reject(new AggregateError(errors, 'All promises were rejected'))
    for (const entry of iterable) {
      const i = index++
      pending++
      Promise.resolve(entry).then(resolve, (reason) => {
        errors[i] = reason // input order, even when rejections settle out of order
        if (--pending === 0) rejectAll()
      })
    }
    if (index === 0) rejectAll() // any of nothing is vacuously false
  })
}

export function race(iterable) {
  return new Promise((resolve, reject) => {
    // First settlement wins because resolve/reject are no-ops afterwards.
    // No entries → nothing ever calls them → forever pending, per spec.
    for (const entry of iterable) {
      Promise.resolve(entry).then(resolve, reject)
    }
  })
}
