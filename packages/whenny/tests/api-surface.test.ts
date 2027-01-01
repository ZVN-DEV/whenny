import { afterEach, describe, expect, it, vi } from 'vitest'
import whenny, { configure, resetConfig } from '../src'

const iso = '2024-02-29T15:04:05.006Z'
const instant = Date.parse(iso)

describe('public date objects', () => {
  afterEach(() => {
    vi.useRealTimers()
    resetConfig()
  })

  it('takes a snapshot of a native date', () => {
    const input = new Date(iso)
    const snapshot = whenny(input)
    input.setTime(0)
    expect(snapshot.valueOf()).toBe(instant)
  })

  it('does not expose internal state through toDate()', () => {
    const date = whenny(instant)
    date.toDate().setTime(0)
    expect(date.toISO()).toBe(iso)
  })

  it('preserves the original when deriving two deadlines', () => {
    const start = whenny('2027-01-31T12:00:00')
    const renewal = start.add(1, 'month')
    const reminder = renewal.subtract(3, 'days')
    expect([start.md, renewal.md, reminder.md]).toEqual(['Jan 31, 2027', 'Feb 28, 2027', 'Feb 25, 2027'])
  })

  it('rounds pre-epoch Unix seconds down, not toward zero', () => {
    expect(whenny(-1).unix()).toBe(-1)
  })

  it('accepts an existing wrapper as input without losing precision', () => {
    expect(whenny(whenny(iso)).valueOf()).toBe(instant)
  })

  it('accepts the epoch as valid', () => {
    expect(whenny(0).isValid()).toBe(true)
  })

  it.each([
    ['short', 'Feb 29'], ['long', 'February 29, 2024'],
    ['time', '3:04 PM'], ['datetime', 'Feb 29, 3:04 PM'], ['iso', iso],
  ] as const)('returns the %s preset on a UTC date', (method, expected) => {
    expect(whenny(instant).utc()[method]()).toBe(expected)
  })

  it('keeps custom styles when deriving dates', () => {
    configure({ styles: { md: 'YYYY/MM/DD' } })
    const date = whenny('2024-02-29T12:00:00')
    resetConfig()
    expect(date.add(1, 'day').md).toBe('2024/03/01')
  })

  it('reads the clock anew on each call', () => {
    vi.useFakeTimers()
    vi.setSystemTime(instant)
    const start = whenny.now()
    vi.advanceTimersByTime(2500)
    expect(whenny.now().valueOf() - start.valueOf()).toBe(2500)
  })

  it('renders the same instant after switching from UTC back to local', () => {
    expect(whenny(iso).utc().local().log).toBe(whenny.local(iso).log)
  })

  it('preserves the originating zone through presentation changes', () => {
    const date = whenny.inZone('Asia/Tokyo', iso)
    expect(date.utc().transfer().originZone).toBe('Asia/Tokyo')
  })

  it('compares a date to now without losing the direction', () => {
    vi.useFakeTimers()
    vi.setSystemTime(instant + 120000)
    expect(whenny(instant).fromNow()).toBe('2 minutes ago')
  })

  it.each(['from', 'since'] as const)('%s honors an explicit reference date', method => {
    expect(whenny(instant)[method](instant - 180000)).toBe('in 3 minutes')
  })

  it('uses the configured smart rules on a date instance', () => {
    configure({ smart: { buckets: [{ older: true, show: '[published] YYYY' }] } })
    expect(whenny(iso).utc().smart({ from: instant + 60000 })).toBe('published 2024')
  })

  it('retains comparison direction through to()', () => {
    expect(whenny(instant).to(instant + 7200000).smart()).toBe('2 hours before')
  })

  it('reports the unsigned distance between two wrappers', () => {
    expect(whenny(instant).distance(whenny(instant - 3660000)).exact()).toBe('1 hour, 1 minute')
  })
})
