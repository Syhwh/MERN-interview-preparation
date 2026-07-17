import { describe, expect, it, vi } from 'vitest'
import { DownloadManager, waitForComplete } from '../src/index.js'

describe('DownloadManager — normal cases', () => {
  it('emits "start" with the total chunk count', () => {
    const dl = new DownloadManager(3)
    const fn = vi.fn()
    dl.on('start', fn)
    dl.begin()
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

  it('waitForComplete resolves with the "complete" payload', async () => {
    const dl = new DownloadManager(2)
    const done = waitForComplete(dl)
    dl.begin()
    dl.advance()
    dl.advance()
    await expect(done).resolves.toEqual({ chunks: 2 })
  })

  it('supports .once for a single delivery', () => {
    const dl = new DownloadManager(3)
    const fn = vi.fn()
    dl.once('progress', fn)
    dl.advance()
    dl.advance()
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('DownloadManager — edge cases', () => {
  it('fail() throws when there is no "error" listener (Node convention)', () => {
    const dl = new DownloadManager(2)
    expect(() => dl.fail(new Error('boom'))).toThrow('boom')
  })

  it('fail() delivers to an "error" listener without throwing', () => {
    const dl = new DownloadManager(2)
    const seen = []
    dl.on('error', (e) => seen.push(e.message))
    expect(() => dl.fail(new Error('disk full'))).not.toThrow()
    expect(seen).toEqual(['disk full'])
  })

  it('waitForComplete rejects if the download errors first', async () => {
    const dl = new DownloadManager(2)
    const done = waitForComplete(dl)
    // once() attaches an 'error' listener, so fail() rejects rather than throwing.
    const assertion = expect(done).rejects.toThrow('network down')
    dl.fail(new Error('network down'))
    await assertion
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

  it('honors options.maxListeners via getMaxListeners()', () => {
    const dl = new DownloadManager(2, { maxListeners: 25 })
    expect(dl.getMaxListeners()).toBe(25)
  })

  it('throws RangeError for a non-positive-integer chunk count', () => {
    expect(() => new DownloadManager(0)).toThrow(RangeError)
    expect(() => new DownloadManager(-1)).toThrow(RangeError)
    expect(() => new DownloadManager(2.5)).toThrow(RangeError)
  })
})
