/**
 * Debounce `fn`: a burst of calls collapses to one invocation `waitMs` after the
 * last call. With `leading: true` it also fires immediately on the first call of a
 * burst. See README.md for the full contract.
 */
export function debounce(fn, waitMs, options = {}) {
  const { leading = false } = options

  let timer = null
  let lastArgs = null // non-null ⇒ a trailing invocation is still owed
  let lastThis
  let result

  function invoke() {
    // Snapshot then clear so a lone leading call doesn't re-fire on the trailing edge.
    const args = lastArgs
    const thisArg = lastThis
    lastArgs = null
    lastThis = undefined
    result = fn.apply(thisArg, args)
    return result
  }

  function onTrailingEdge() {
    timer = null
    if (lastArgs) invoke()
  }

  function debounced(...args) {
    lastArgs = args
    lastThis = this

    if (timer === null) {
      // Leading edge of a fresh burst.
      if (leading) invoke() // clears lastArgs; an isolated call won't fire again
    } else {
      clearTimeout(timer)
    }
    timer = setTimeout(onTrailingEdge, waitMs)
    return result
  }

  debounced.cancel = () => {
    if (timer !== null) clearTimeout(timer)
    timer = null
    lastArgs = null
    lastThis = undefined
  }

  debounced.flush = () => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
      if (lastArgs) invoke()
    }
    return result
  }

  debounced.pending = () => lastArgs !== null

  return debounced
}
