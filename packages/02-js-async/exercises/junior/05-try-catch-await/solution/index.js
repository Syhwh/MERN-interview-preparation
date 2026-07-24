/**
 * Run `fn` and report the outcome as a plain result object, distinguishing a
 * synchronous throw from an asynchronous rejection. See README.md.
 */
export async function attempt(fn) {
  let pending
  try {
    pending = fn()
  } catch (error) {
    // fn threw before it ever returned — a synchronous failure. The caught
    // value is the original error; hand it back untouched.
    return { ok: false, error, kind: 'sync' }
  }
  try {
    const value = await pending
    return { ok: true, value }
  } catch (error) {
    // fn returned a promise that rejected — an asynchronous failure.
    return { ok: false, error, kind: 'async' }
  }
}

/**
 * Run `task`, always running and awaiting `cleanup` afterwards (on success and
 * on failure), then resolve with the task's value or reject with its original
 * error. See README.md.
 */
export async function withCleanup(task, cleanup) {
  try {
    return await task()
  } finally {
    // `finally` runs on both the success and the failure path. Awaiting it here
    // means the returned promise does not settle until cleanup has finished,
    // and because we do not catch anything the task's original error still
    // propagates.
    await cleanup()
  }
}
