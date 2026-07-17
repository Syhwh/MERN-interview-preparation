/**
 * Debounce and throttle: the two classic call-rate limiters.
 * See README.md for the full contract.
 */

/**
 * Debounce `fn` on the trailing edge. The single timer *is* the state: every
 * call clears the previous timer and starts a new one, so `fn` runs only once
 * the caller has been quiet for `waitMs`.
 */
export function debounce(fn, waitMs) {
  let timerId
  let lastArgs
  let lastThis

  function debounced(...args) {
    // Capture the latest call so the trailing fire uses fresh args, not a
    // stale closure from the first call of the burst.
    lastArgs = args
    lastThis = this
    if (timerId !== undefined) clearTimeout(timerId)
    timerId = setTimeout(() => {
      timerId = undefined
      const args_ = lastArgs
      const this_ = lastThis
      lastArgs = lastThis = undefined
      fn.apply(this_, args_)
    }, waitMs)
  }

  debounced.cancel = () => {
    if (timerId !== undefined) clearTimeout(timerId)
    timerId = lastArgs = lastThis = undefined
  }

  return debounced
}

/**
 * Throttle `fn` on the leading edge plus one trailing call. `lastInvokeTime`
 * (undefined while idle) decides leading vs. windowed; a single trailing timer
 * is scheduled only when a call actually lands during the window.
 */
export function throttle(fn, waitMs) {
  let timerId
  let lastArgs
  let lastThis
  let lastInvokeTime

  function invoke(thisArg, args) {
    lastInvokeTime = Date.now()
    fn.apply(thisArg, args)
  }

  function throttled(...args) {
    const now = Date.now()
    // First call of an idle period → fire on the leading edge immediately.
    if (lastInvokeTime === undefined) {
      invoke(this, args)
      return
    }
    const remaining = waitMs - (now - lastInvokeTime)
    if (remaining <= 0) {
      // The window has fully elapsed — treat this as a fresh leading edge.
      if (timerId !== undefined) {
        clearTimeout(timerId)
        timerId = undefined
      }
      invoke(this, args)
      return
    }
    // Inside the window: remember the latest call for a single trailing fire.
    lastArgs = args
    lastThis = this
    if (timerId === undefined) {
      timerId = setTimeout(() => {
        timerId = undefined
        const args_ = lastArgs
        const this_ = lastThis
        lastArgs = lastThis = undefined
        invoke(this_, args_)
      }, remaining)
    }
  }

  throttled.cancel = () => {
    if (timerId !== undefined) clearTimeout(timerId)
    timerId = lastArgs = lastThis = lastInvokeTime = undefined
  }

  return throttled
}
