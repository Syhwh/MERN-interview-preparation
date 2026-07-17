/**
 * Debounce `fn`: collapse bursts of calls into controlled invocations.
 * See README.md for the full contract.
 */
export function debounce(fn, waitMs, options = {}) {
  const { leading = false, trailing = true, maxWaitMs } = options
  const hasMaxWait = maxWaitMs !== undefined

  let timerId
  let lastArgs
  let lastThis
  let lastCallTime // when the wrapper was last called
  let lastInvokeTime = 0 // when fn last actually ran (or the burst anchor for maxWait)
  let result

  function invoke(time) {
    const args = lastArgs
    const thisArg = lastThis
    // Clear BEFORE invoking: a leading fire must not leave args behind for a
    // phantom trailing fire, and we must not retain references after use.
    lastArgs = lastThis = undefined
    lastInvokeTime = time
    result = fn.apply(thisArg, args)
    return result
  }

  function shouldInvoke(time) {
    if (lastCallTime === undefined) return true // first call of a fresh burst
    const sinceCall = time - lastCallTime
    const sinceInvoke = time - lastInvokeTime
    return sinceCall >= waitMs || (hasMaxWait && sinceInvoke >= maxWaitMs)
  }

  function remainingWait(time) {
    const untilQuiet = waitMs - (time - lastCallTime)
    return hasMaxWait
      ? Math.min(untilQuiet, maxWaitMs - (time - lastInvokeTime))
      : untilQuiet
  }

  function timerExpired() {
    const time = Date.now()
    if (shouldInvoke(time)) {
      trailingEdge(time)
      return
    }
    // A call landed during the wait — re-arm for exactly the time still owed.
    timerId = setTimeout(timerExpired, remainingWait(time))
  }

  function leadingEdge(time) {
    // Anchor maxWait accounting at burst start even when leading is false.
    lastInvokeTime = time
    timerId = setTimeout(timerExpired, waitMs)
    return leading ? invoke(time) : result
  }

  function trailingEdge(time) {
    timerId = undefined
    // lastArgs is only set if a call happened since the last invocation, so a
    // lone leading fire never echoes as a trailing fire.
    if (trailing && lastArgs !== undefined) return invoke(time)
    lastArgs = lastThis = undefined
    return result
  }

  function debounced(...args) {
    const time = Date.now()
    const isInvoking = shouldInvoke(time)

    lastArgs = args
    lastThis = this
    lastCallTime = time

    if (isInvoking) {
      if (timerId === undefined) return leadingEdge(time)
      if (hasMaxWait) {
        // Hot path under constant calls: maxWait elapsed — fire now, keep going.
        timerId = setTimeout(timerExpired, waitMs)
        return invoke(time)
      }
    }
    if (timerId === undefined) timerId = setTimeout(timerExpired, waitMs)
    return result
  }

  debounced.cancel = () => {
    if (timerId !== undefined) clearTimeout(timerId)
    lastInvokeTime = 0
    lastArgs = lastThis = lastCallTime = timerId = undefined
  }

  debounced.flush = () => {
    if (timerId === undefined) return result
    clearTimeout(timerId)
    return trailingEdge(Date.now())
  }

  debounced.pending = () => timerId !== undefined

  return debounced
}

/**
 * Throttle `fn`: invoke at most once per `waitMs` during constant calls.
 *
 * Throttle IS debounce with `maxWaitMs === waitMs`: the quiet-period timer can
 * never outlive the max-wait guarantee, so an invocation happens every window.
 */
export function throttle(fn, waitMs, options = {}) {
  const { leading = true, trailing = true } = options
  return debounce(fn, waitMs, { leading, trailing, maxWaitMs: waitMs })
}
