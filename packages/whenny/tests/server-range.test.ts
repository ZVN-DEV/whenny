import { describe, expect, it } from 'vitest'
import { createConfig } from '../src/config'
import { WhennyError } from '../src/errors'
import { mergeRanges, periodRange, timeRange, type TimeRange } from '../src/server/range'

const ny = 'America/New_York'
const config = createConfig({ calendar: { weekStartsOn: 'monday' } })
const bounds = (items: TimeRange[]) => items.map(r => r.params().map(Number))

describe('database time windows', () => {
  it('uses an inclusive start and exclusive end for every adapter', () => {
    const range = timeRange(0, 1000)
    expect(range.contains(0)).toBe(true)
    expect(range.contains(999)).toBe(true)
    expect(range.contains(1000)).toBe(false)
    expect(range.prisma()).toEqual({ gte: new Date(0), lt: new Date(1000) })
    expect(range.params()).toEqual([new Date(0), new Date(1000)])
    expect(JSON.parse(JSON.stringify(range))).toEqual({
      start: '1970-01-01T00:00:00.000Z', end: '1970-01-01T00:00:01.000Z',
    })
  })

  it('does not share dates with inputs, getters or adapters', () => {
    const original = new Date(100)
    const range = timeRange(original, 200)
    original.setTime(0)
    range.start.setTime(0)
    range.end.setTime(0)
    range.params()[0].setTime(0)
    range.prisma().lt.setTime(0)
    expect(bounds([range])).toEqual([[100, 200]])
  })

  it.each([[0, 0], [8, 7], [0, NaN]])('rejects invalid or empty ranges %s to %s', (start, end) => {
    expect(() => timeRange(start, end)).toThrow(WhennyError)
  })

  it.each([
    ['2026-03-08T18:00Z', '2026-03-08T05:00Z', '2026-03-09T04:00Z', 23],
    ['2026-11-01T18:00Z', '2026-11-01T04:00Z', '2026-11-02T05:00Z', 25],
  ] as const)('covers a local day exactly during a clock change at %s', (date, start, end, hours) => {
    const range = periodRange(new Date(date), 'day', ny, config)
    expect(range.params()).toEqual([new Date(start), new Date(end)])
    expect(range.durationMs).toBe(hours * 3600000)
    expect(range.splitBy('hour')).toHaveLength(hours)
    expect(range.contains(end)).toBe(false)
  })

  it('retains the reporting timezone and week start when splitting a month', () => {
    const month = periodRange(new Date('2026-03-08T18:00Z'), 'month', ny, config)
    const weeks = month.splitBy('week')
    expect(weeks[0].params()).toEqual([new Date('2026-03-01T05:00Z'), new Date('2026-03-02T05:00Z')])
    expect(weeks.at(-1)?.end).toEqual(new Date('2026-04-01T04:00Z'))
    expect(weeks.every((w, i) => i === 0 || +weeks[i - 1].end === +w.start)).toBe(true)
    expect(weeks.reduce((sum, w) => sum + w.durationMs, 0)).toBe(month.durationMs)
  })

  it('clips partial days and skips an omitted civil date', () => {
    const days = timeRange('2011-12-29T20:00Z', '2011-12-30T20:00Z').splitBy('day', { timezone: 'Pacific/Apia' })
    expect(days.map(d => d.durationMs / 3600000)).toEqual([14, 10])
  })
})

describe('availability', () => {
  it('merges nested and adjacent reservations but treats touching bookings as non-overlapping', () => {
    const a = timeRange(1, 3)
    const b = timeRange(3, 5)
    expect(a.overlaps(b)).toBe(false)
    expect(a.intersection(b)).toBeNull()
    expect(bounds([a.intersection(timeRange(2, 4))!])).toEqual([[2, 3]])
    const windows = [b, a, timeRange(1, 2), timeRange(7, 9)]
    expect(bounds(mergeRanges(windows))).toEqual([[1, 5], [7, 9]])
    expect(windows[0]).toBe(b)
    expect(mergeRanges([])).toEqual([])
  })

  it('subtracts busy ranges clipped to the requested window', () => {
    const open = timeRange(10, 50)
    expect(bounds(open.subtract([{ start: 45, end: 60 }, timeRange(5, 20), timeRange(25, 35)])))
      .toEqual([[20, 25], [35, 45]])
    expect(open.subtract(open)).toEqual([])
    expect(bounds(open.subtract(timeRange(0, 5)))).toEqual([[10, 50]])
    expect(() => open.overlaps({ start: 10, end: 5 })).toThrow(WhennyError)
  })

  it('fits slots on the original grid, even when a booking ends off-grid', () => {
    const minute = 60_000
    const open = timeRange(0, 120 * minute)
    const slots = open.slots(30, {
      stepMinutes: 15,
      busy: [timeRange(30 * minute, 51 * minute)],
    })
    expect(slots.map(s => +s.start / minute)).toEqual([0, 60, 75, 90])
    expect(slots.at(-1)?.end).toEqual(open.end)
    expect(open.slots(30, { limit: 2 })).toHaveLength(2)
    expect(open.slots(121)).toEqual([])
  })

  it('returns distinct real slots in both occurrences of a repeated hour', () => {
    const fall = periodRange(new Date('2026-11-01T18:00Z'), 'day', ny, config)
    expect(fall.slots(60)).toHaveLength(25)
    expect(fall.slots(60)[2].start).toEqual(new Date('2026-11-01T06:00Z'))
  })

  it('agrees with a minute-by-minute availability scan for every eight-minute calendar', () => {
    const minute = 60_000
    const range = timeRange(0, 8 * minute)
    for (let mask = 0; mask < 256; mask++) {
      const busy = Array.from({ length: 8 }, (_, i) => i)
        .filter(i => mask & (1 << i))
        .map(i => timeRange(i * minute, (i + 1) * minute))
      const starts = range.slots(2, { stepMinutes: 1, busy }).map(slot => +slot.start / minute)
      const expected = Array.from({ length: 7 }, (_, i) => i).filter(i => !(mask & (3 << i)))
      expect(starts).toEqual(expected)
    }
  })

  it('rejects unbounded expansions and invalid settings', () => {
    const window = timeRange(0, 86400_000 * 30)
    expect(() => window.splitBy('millisecond')).toThrow(WhennyError)
    expect(() => window.slots(1)).toThrow(WhennyError)
    expect(() => window.slots(0)).toThrow(WhennyError)
    expect(() => window.slots(30, { stepMinutes: NaN })).toThrow(WhennyError)
    expect(() => window.slots(30, { limit: -1 })).toThrow(WhennyError)
    expect(() => window.splitBy('day', { timezone: 'invalid' })).toThrow(WhennyError)
  })
})
