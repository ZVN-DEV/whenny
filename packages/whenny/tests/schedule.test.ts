import { describe, expect, it, vi } from 'vitest'
import { createConfig } from '../src/config'
import { WhennyError } from '../src/errors'
import { every } from '../src/server/schedule'

const utc = { from: '2026-01-01T00:00Z', timezone: 'UTC' }
const iso = (dates: Date[]) => dates.map(d => d.toISOString())

describe('recurring schedules', () => {
  it('captures the default reference once, not at each next() call', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date(utc.from))
      const schedule = every('second Tuesday', { timezone: 'UTC' }).at('9am')
      vi.setSystemTime(new Date('2026-02-01'))
      expect(schedule.next()).toEqual(new Date('2026-01-13T09:00Z'))
      expect(every('last business day of month', { timezone: 'UTC' }).next(12)).toHaveLength(12)
    } finally {
      vi.useRealTimers()
    }
  })

  it('computes ordinal weekdays, including months without a fifth occurrence', () => {
    expect(every('second Tuesday', utc).at('9am').next()).toEqual(new Date('2026-01-13T09:00Z'))
    expect(iso(every('5th Friday of the month', utc).next(2))).toEqual([
      '2026-01-30T00:00:00.000Z', '2026-05-29T00:00:00.000Z',
    ])
    expect(every('last Sunday', utc).at('12pm').next()).toEqual(new Date('2026-01-25T12:00Z'))
  })

  it('uses working days and closures when finding monthly cutoffs', () => {
    const config = createConfig({ calendar: {
      businessDays: ['tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
      holidays: ['2026-01-31', '2026-01-30', '2026-01-01'],
    } })
    const dates = every('last business day of month', { ...utc, config }).next(12)
    expect(dates).toHaveLength(12)
    expect(dates[0]).toEqual(new Date('2026-01-29T00:00Z'))
    expect(dates[1]).toEqual(new Date('2026-02-28T00:00Z'))
    expect(every('first business day of month', { ...utc, config }).next()).toEqual(new Date('2026-01-02T00:00Z'))
  })

  it('does not let a shortened month move the anchor', () => {
    const monthly = every('monthly', { ...utc, from: '2026-01-31T12:00Z' })
    expect(iso(monthly.next(3))).toEqual([
      '2026-02-28T00:00:00.000Z', '2026-03-31T00:00:00.000Z', '2026-04-30T00:00:00.000Z',
    ])
    expect(every('last day of month', utc).next()).toEqual(new Date('2026-01-31T00:00Z'))
    expect(every('2 months', utc).next()).toEqual(new Date('2026-03-01T00:00Z'))
    expect(every('yearly', { ...utc, from: '2024-02-29' }).next(4)[3]).toEqual(new Date('2028-02-29'))
  })

  it('keeps the captured reference, clock and results independent across branches', () => {
    const from = new Date('2026-01-01T09:00Z')
    const base = every(' Thursday ', { ...utc, from })
    const morning = base.at('9 am')
    from.setTime(0)
    morning.next().setTime(0)
    expect(morning.next()).toEqual(new Date('2026-01-08T09:00Z'))
    expect(base.at('13:45:30').next()).toEqual(new Date('2026-01-01T13:45:30Z'))
    expect(base.next()).toEqual(new Date('2026-01-08T00:00Z'))
    expect(base.next(1)).toEqual([base.next()])
  })

  it('preserves the interval phase and half-open range, even before the anchor', () => {
    const schedule = every('2 weeks', utc).at('12am')
    expect(iso(schedule.between('2025-12-18', '2026-01-29'))).toEqual([
      '2025-12-18T00:00:00.000Z', '2026-01-01T00:00:00.000Z', '2026-01-15T00:00:00.000Z',
    ])
    expect(schedule.between(0, 0)).toEqual([])
    expect(every('weekly', utc).next()).toEqual(new Date('2026-01-08'))
    expect(every('2 days', { ...utc, from: 0 }).next()).toEqual(new Date('1970-01-03'))
  })

  it('respects holidays without changing ordinary weekdays', () => {
    const config = createConfig({ calendar: { holidays: ['2026-01-05'] } })
    const options = { ...utc, config, from: '2026-01-02T18:00Z' }
    const business = every('business day', options)
    config.calendar.businessDays.length = 0
    expect(business.next()).toEqual(new Date('2026-01-06'))
    expect(every('weekdays', options).next()).toEqual(new Date('2026-01-05'))
  })

  it('moves through gaps only once, without drifting on later days', () => {
    const ny = { from: '2026-03-07T00:00Z', timezone: 'America/New_York' }
    expect(iso(every('day', ny).at('02:30').next(3))).toEqual([
      '2026-03-07T07:30:00.000Z', '2026-03-08T07:30:00.000Z', '2026-03-09T06:30:00.000Z',
    ])
    expect(iso(every('daily', { ...ny, from: '2026-11-01T00:00Z' }).at('1:30am').next(2))).toEqual([
      '2026-11-01T05:30:00.000Z', '2026-11-02T06:30:00.000Z',
    ])
  })

  it('keeps a requested weekday and local time across a large series', () => {
    const dates = every('second Tuesday', { ...utc, timezone: 'America/New_York' }).at('9am').next(120)
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', weekday: 'short', day: 'numeric', hour: 'numeric', hourCycle: 'h23',
    })
    for (const date of dates) {
      const parts = Object.fromEntries(fmt.formatToParts(date).map(part => [part.type, part.value]))
      expect(parts.weekday).toBe('Tue')
      expect(+parts.day).toBeGreaterThanOrEqual(8)
      expect(+parts.day).toBeLessThanOrEqual(14)
      expect(+parts.hour).toBe(9)
    }
  })

  it('skips a missing local date without emitting two copies of the next day', () => {
    expect(iso(every('day', { from: '2011-12-29T21:00Z', timezone: 'Pacific/Apia' }).next(2))).toEqual([
      '2011-12-30T10:00:00.000Z', '2011-12-31T10:00:00.000Z',
    ])
    expect(every('last business day of month', {
      from: '2011-12-01T00:00Z', timezone: 'Pacific/Apia',
    }).next()).toEqual(new Date('2011-12-29T10:00:00Z'))
  })

  it('retains the wall clock and reference on a zone change', () => {
    const morning = every('daily', utc).at('9am')
    expect(morning.inZone('America/New_York').next()).toEqual(new Date('2026-01-01T14:00Z'))
    expect(morning.next()).toEqual(new Date('2026-01-01T09:00Z'))
    expect(morning.inZone('Asia/Tokyo').next()).toEqual(new Date('2026-01-02T00:00Z'))
  })

  it.each(['', 'every once in a while', '6th Friday', '0 weeks', '-1 day', '22.5 days', 'constructor'])(
    'rejects unsupported rules: %s', rule => expect(() => every(rule, utc)).toThrow(WhennyError)
  )
  it.each(['24:00', '7:61', '1:20:60', '13pm', '00am', 'now'])(
    'rejects invalid times: %s', time => expect(() => every('day', utc).at(time)).toThrow(WhennyError)
  )
  it('enforces finite output bounds and valid dates', () => {
    const d = every('day', utc)
    for (const n of [0, 1.5, 1001, Infinity, NaN]) expect(() => d.next(n)).toThrow(WhennyError)
    expect(() => d.between('2026-01-01', '2026-01-10', 2)).toThrow(WhennyError)
    expect(() => d.between('2026-01-02', '2026-01-01')).toThrow(WhennyError)
    expect(() => every('day', { timezone: 'Invalid/Zone' })).toThrow(WhennyError)
    expect(() => every('day', { ...utc, from: new Date(NaN) })).toThrow(WhennyError)
    expect(() => every('day', { ...utc, from: 8640000000000000 }).next()).toThrow(WhennyError)
    expect(() => every('100000 years', utc).next(4)).toThrow(WhennyError)
  })
})
