/**
 * Evaluator-owned tests added by Codex for assessment 04.
 * Do not edit these tests while completing the assessment.
 */
import { describe, expect, it, vi } from 'vitest'
import { createOneShotGate } from '../src/index'

describe('createOneShotGate', () => {
  it('starts disabled by default without consuming the attempt', () => {
    const fn = vi.fn(() => 'ready')
    const gate = createOneShotGate(fn)

    expect(gate.enabled()).toBe(false)
    expect(gate.attempted()).toBe(false)
    expect(gate.run()).toBeUndefined()
    expect(gate.attempted()).toBe(false)
    expect(fn).not.toHaveBeenCalled()
  })

  it('coerces the initial value and manages private enabled state', () => {
    const gate = createOneShotGate(() => 'ready', 'truthy')

    expect(gate.enabled()).toBe(true)
    expect(gate.disable()).toBe(false)
    expect(gate.enabled()).toBe(false)
    expect(gate.toggle()).toBe(true)
    expect(gate.enable()).toBe(true)
  })

  it('runs once when enabled and caches the first result', () => {
    const fn = vi.fn((value: number) => ({ value }))
    const gate = createOneShotGate(fn, true)

    const first = gate.run(1)
    const second = gate.run(999)

    expect(first).toEqual({ value: 1 })
    expect(second).toBe(first)
    expect(gate.attempted()).toBe(true)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('caches an undefined first result using an attempt flag', () => {
    const fn = vi.fn((_value: string) => undefined)
    const gate = createOneShotGate(fn, true)

    expect(gate.run('first')).toBeUndefined()
    expect(gate.run('second')).toBeUndefined()
    expect(fn).toHaveBeenCalledOnce()
    expect(fn).toHaveBeenCalledWith('first')
  })

  it('forwards every argument and the first call-site receiver', () => {
    function describe(this: { prefix: string }, ...values: number[]) {
      return `${this.prefix}:${values.join(',')}`
    }

    const gate = createOneShotGate(describe, true)
    const firstReceiver = { prefix: 'first', run: gate.run }
    const laterReceiver = { prefix: 'later', run: gate.run }

    expect(firstReceiver.run(1, 2, 3)).toBe('first:1,2,3')
    expect(laterReceiver.run(9)).toBe('first:1,2,3')
  })

  it('consumes the attempt before a throw and never retries', () => {
    const fn = vi.fn(() => {
      throw new Error('boom')
    })
    const gate = createOneShotGate(fn, true)

    expect(() => gate.run()).toThrow('boom')
    expect(gate.attempted()).toBe(true)
    expect(gate.run()).toBeUndefined()
    expect(fn).toHaveBeenCalledOnce()
  })

  it('prevents reentrant execution', () => {
    let gate: ReturnType<typeof createOneShotGate<() => undefined>>
    const fn = vi.fn(() => gate.run())
    gate = createOneShotGate(fn, true)

    expect(gate.run()).toBeUndefined()
    expect(fn).toHaveBeenCalledOnce()
  })

  it('returns the cached result after enabled-state changes', () => {
    const fn = vi.fn(() => 'cached')
    const gate = createOneShotGate(fn, true)

    expect(gate.run()).toBe('cached')
    gate.disable()
    expect(gate.run()).toBe('cached')
    expect(fn).toHaveBeenCalledOnce()
  })

  it('creates fully independent instances', () => {
    const fn = vi.fn(() => 'value')
    const first = createOneShotGate(fn, true)
    const second = createOneShotGate(fn, false)

    expect(first.run()).toBe('value')
    expect(first.attempted()).toBe(true)
    expect(second.attempted()).toBe(false)
    expect(second.enabled()).toBe(false)
    expect(fn).toHaveBeenCalledOnce()
  })

  it('exposes only the documented methods and no state fields', () => {
    const gate = createOneShotGate(() => 'ready')

    expect(Object.keys(gate).sort()).toEqual(
      ['attempted', 'disable', 'enable', 'enabled', 'run', 'toggle'].sort(),
    )
  })
})
