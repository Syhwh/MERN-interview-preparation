import { describe, expect, it, vi } from 'vitest'
import { DownloadManager, waitForComplete } from '../src/index.js'

describe('DownloadManager — lifecycle events', () => {
  it('emits "start" with the total chunk count and returns this from begin()', () => {
    const dl = new DownloadManager(3)
    const fn = vi.fn()
    dl.on('start', fn)
    expect(dl.begin()).toBe(dl)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith(3)
  })

  it('emits "progress" once per advance() with integer percent', () => {
    const dl = new DownloadManager(4)
    const pcts = []
    dl.on('progress', (p) => pcts.push(p))
    dl.begin()
    dl.advance()
    dl.advance()
    dl.advance()
    dl.advance()
    expect(pcts).toEqual([25, 50, 75, 100])
  })

  it('advance() returns the integer percent complete after the chunk', () => {
    const dl = new DownloadManager(4)
    expect(dl.advance()).toBe(25)
    expect(dl.advance()).toBe(50)
    expect(dl.advance()).toBe(75)
    expect(dl.advance()).toBe(100)
  })

  it('emits "complete" with the result payload on the final chunk', () => {
    const dl = new DownloadManager(2)
    const fn = vi.fn()
    dl.on('complete', fn)
    dl.advance() // 50%
    expect(fn).not.toHaveBeenCalled()
    dl.advance() // 100% → complete
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith({ chunks: 2 })
  })

  it('emits "complete" exactly once even when advanced past 100% repeatedly', () => {
    const dl = new DownloadManager(2)
    const fn = vi.fn()
    dl.on('complete', fn)
    dl.advance() // 50%
    dl.advance() // 100% → complete
    dl.advance() // over-advance — must NOT re-emit 'complete'
    dl.advance() // over-advance — must NOT re-emit 'complete'
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith({ chunks: 2 })
  })

  it('begin() emits "start" first: full lifecycle order is start → progress… → complete', () => {
    const dl = new DownloadManager(2)
    const events = []
    dl.on('start', (total) => events.push(['start', total]))
    dl.on('progress', (pct) => events.push(['progress', pct]))
    dl.on('complete', (result) => events.push(['complete', result]))
    dl.begin()
    dl.advance()
    dl.advance()
    expect(events).toEqual([
      ['start', 2],
      ['progress', 50],
      ['progress', 100],
      ['complete', { chunks: 2 }],
    ])
  })

  it('supports .once for a single delivery', () => {
    const dl = new DownloadManager(3)
    const fn = vi.fn()
    dl.once('progress', fn)
    dl.advance()
    dl.advance()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('a listener removed via off()/removeListener stops receiving events', () => {
    const dl = new DownloadManager(3)
    const fn = vi.fn()
    dl.on('progress', fn)
    dl.advance()
    dl.off('progress', fn)
    dl.advance()
    dl.advance()
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('DownloadManager — progress percent semantics', () => {
  it('rounds the percent with Math.round (3 chunks → 33, 67, 100)', () => {
    const dl = new DownloadManager(3)
    const pcts = []
    dl.on('progress', (p) => pcts.push(p))
    dl.advance()
    dl.advance()
    dl.advance()
    expect(pcts).toEqual([33, 67, 100])
  })

  it('never exceeds 100%: advancing past the last chunk stays at 100', () => {
    const dl = new DownloadManager(2)
    expect(dl.advance()).toBe(50)
    expect(dl.advance()).toBe(100)
    expect(dl.advance()).toBe(100) // over-advance is capped, not > 100
  })
})

describe('DownloadManager — error convention', () => {
  it('fail() throws when there is no "error" listener (Node convention)', () => {
    const dl = new DownloadManager(2)
    expect(() => dl.fail(new Error('boom'))).toThrow('boom')
  })

  it('fail() delivers to an "error" listener without throwing and returns this', () => {
    const dl = new DownloadManager(2)
    const seen = []
    dl.on('error', (e) => seen.push(e.message))
    expect(dl.fail(new Error('disk full'))).toBe(dl)
    expect(seen).toEqual(['disk full'])
  })
})

describe('DownloadManager — waitForComplete (events.once bridge)', () => {
  it('resolves with the exact "complete" payload (unwrapped, not an array)', async () => {
    const dl = new DownloadManager(2)
    const done = waitForComplete(dl)
    dl.begin()
    dl.advance()
    dl.advance()
    await expect(done).resolves.toEqual({ chunks: 2 })
  })

  it('rejects if the download errors before completing', async () => {
    const dl = new DownloadManager(2)
    const done = waitForComplete(dl)
    // once() attaches an 'error' listener, so fail() rejects rather than throwing.
    const assertion = expect(done).rejects.toThrow('network down')
    dl.fail(new Error('network down'))
    await assertion
  })
})

describe('DownloadManager — configuration & validation', () => {
  it('honors options.maxListeners via getMaxListeners()', () => {
    const dl = new DownloadManager(2, { maxListeners: 25 })
    expect(dl.getMaxListeners()).toBe(25)
  })

  it('keeps the Node default max listeners (10) when no option is given', () => {
    const dl = new DownloadManager(2)
    expect(dl.getMaxListeners()).toBe(10)
  })

  it('throws RangeError for a non-positive-integer chunk count', () => {
    expect(() => new DownloadManager(0)).toThrow(RangeError)
    expect(() => new DownloadManager(-1)).toThrow(RangeError)
    expect(() => new DownloadManager(2.5)).toThrow(RangeError)
  })
})
