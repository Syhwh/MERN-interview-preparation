/**
 * Time-based throttle: at most one invocation per `waitMs` window. The leading edge
 * always fires; calls inside the window are suppressed and (if `trailing`) coalesced
 * into a single call at the window's end with the LAST args. See README.md.
 */
export function throttle(fn, waitMs, options = {}) {
  const { trailing = true } = options

  let timer = null // non-null ⇒ a window is open
  let lastArgs = null // latest suppressed call's args (for the trailing edge)
  let lastThis
  let result

  function openWindow() {
    timer = setTimeout(onWindowEnd, waitMs)
  }

  function onWindowEnd() {
    timer = null
    if (trailing && lastArgs) {
      // The trailing call is itself the leading edge of the next window.
      const args = lastArgs
      const thisArg = lastThis
      lastArgs = null
      lastThis = undefined
      result = fn.apply(thisArg, args)
      openWindow()
    }
  }

  function throttled(...args) {
    if (timer === null) {
      // Leading edge: fire now and open the window.
      result = fn.apply(this, args)
      openWindow()
    } else {
      // Inside the window: suppress, but remember the latest call for the trailing edge.
      lastArgs = args
      lastThis = this
    }
    return result
  }

  throttled.cancel = () => {
    if (timer !== null) clearTimeout(timer)
    timer = null
    lastArgs = null
    lastThis = undefined
  }

  return throttled
}
