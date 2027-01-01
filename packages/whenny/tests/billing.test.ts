import { describe, expect, it } from 'vitest'
import { billingPeriod, nextBillingDate, prorate } from '../src/server/billing'
import { WhennyError } from '../src/errors'

const ny = 'America/New_York'
const utc = 'UTC'
const jan = new Date('2027-01-31T17:00:00.123Z')

describe('anchored billing periods', () => {
  it('clamps February but returns to the original day and wall clock in March', () => {
    const feb = nextBillingDate(jan, ny)
    expect(feb.toISOString()).toBe('2027-02-28T17:00:00.123Z')
    expect(billingPeriod(jan, ny, { asOf: +feb - 1 })).toEqual({ start: jan, end: feb })
    expect(billingPeriod(jan, ny, { asOf: feb })).toEqual({
      start: feb, end: new Date('2027-03-31T16:00:00.123Z'),
    })
    feb.setTime(0)
    expect(jan.toISOString()).toBe('2027-01-31T17:00:00.123Z')
    expect(billingPeriod(jan, ny).start).not.toBe(jan)
  })

  it('resumes leap-day billing without drifting to February 28', () => {
    const leap = new Date('2024-02-29T12:00Z')
    const period = billingPeriod(leap, utc, { unit: 'year', asOf: '2027-10-01T12:00Z' })
    expect(period.start.toISOString()).toBe('2027-02-28T12:00:00.000Z')
    expect(period.end.toISOString()).toBe('2028-02-29T12:00:00.000Z')
  })

  it.each([
    ['day', 10, '2027-02-10'], ['week', 2, '2027-02-14'], ['month', 3, '2027-04-30'],
    ['quarter', 2, '2027-07-31'], ['year', 5, '2032-01-31'],
  ] as const)('supports intervals of %s', (unit, interval, end) => {
    expect(nextBillingDate(jan, utc, { unit, interval })).toEqual(new Date(end + 'T17:00:00.123Z'))
  })

  it('uses epoch zero and jumps directly to distant cycles', () => {
    const anchor = new Date('1900-01-01T00:00Z')
    expect(billingPeriod(anchor, utc, { unit: 'day', asOf: 0 }).start.getTime()).toBe(0)
    expect(nextBillingDate(anchor, utc, { unit: 'day', asOf: '2900-01-01' })).toEqual(new Date('2900-01-02'))
  })

  it('returns to the requested wall time after a spring gap', () => {
    const anchor = new Date('2026-03-07T07:30Z')
    const asOf = new Date('2026-03-08T07:30Z')
    expect(nextBillingDate(anchor, ny, { unit: 'day' })).toEqual(asOf)
    expect(billingPeriod(anchor, ny, { unit: 'day', asOf })).toEqual({
      start: asOf, end: new Date('2026-03-09T06:30Z'),
    })
  })

  it('renews only once during a repeated hour', () => {
    const anchor = new Date('2026-10-31T05:30Z')
    expect(billingPeriod(anchor, ny, { unit: 'day', asOf: '2026-11-01T06:30Z' })).toEqual({
      start: new Date('2026-11-01T05:30Z'), end: new Date('2026-11-02T06:30Z'),
    })
  })

  it('handles a skipped civil day without emitting a zero-length period', () => {
    const anchor = new Date('2011-12-29T22:00Z')
    const zone = 'Pacific/Apia'
    const options = { unit: 'day', asOf: '2011-12-30T20:00Z' } as const
    const end = new Date('2011-12-30T22:00Z')
    expect(billingPeriod(anchor, zone, options)).toEqual({ start: anchor, end })
    expect(nextBillingDate(anchor, zone, { ...options, asOf: end })).toEqual(new Date('2011-12-31T22:00Z'))
  })

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER])('rejects invalid interval %s', interval => {
    expect(() => billingPeriod(jan, ny, { interval })).toThrow(WhennyError)
  })

  it('rejects invalid anchors, calendar settings and pre-subscription lookups', () => {
    expect(() => billingPeriod(new Date(NaN), utc)).toThrow(WhennyError)
    expect(() => billingPeriod(jan, 'Missing/Zone')).toThrow(WhennyError)
    expect(() => billingPeriod(jan, ny, { unit: 'hour' as never })).toThrow(WhennyError)
    expect(() => billingPeriod(jan, ny, { asOf: 0 })).toThrow(WhennyError)
  })
})

describe('proration in minor units', () => {
  const start = new Date('2026-03-07T17:00Z')
  const stop = new Date('2026-03-08T16:00Z')
  it('allows elapsed time and calendar days to differ across daylight saving', () => {
    const options = { unit: 'day', interval: 2 } as const
    expect(prorate(start, 4700, stop, ny, options)).toBe(2300)
    expect(prorate(start, 4700, stop, ny, { ...options, basis: 'calendar' })).toBe(2350)
    expect(prorate(start, 4700, stop, ny, { ...options, portion: 'remaining' })).toBe(2400)
  })

  it('clamps cancellations at both ends of the selected period', () => {
    const options = { asOf: '2027-03-01' }
    expect(prorate(jan, 999, jan, ny, options)).toBe(0)
    expect(prorate(jan, 999, '2027-04-01', ny, options)).toBe(999)
    expect(prorate(jan, 999, jan, ny)).toBe(0)
    expect(prorate(jan, 999, nextBillingDate(jan, ny), ny)).toBe(999)
    expect(prorate(jan, 0, jan, ny)).toBe(0)
  })

  it('rounds once even when intermediate products exceed Number precision', () => {
    const midpoint = +start + 43_200_000
    const options = { unit: 'day' } as const
    expect(prorate(start, 101, midpoint, utc, options)).toBe(51)
    expect(prorate(start, 101, midpoint, utc, { ...options, portion: 'remaining' })).toBe(50)
    expect(prorate(start, 101, midpoint, utc, { ...options, rounding: 'half-even' })).toBe(50)
    expect(prorate(start, 103, midpoint, utc, { ...options, rounding: 'half-even' })).toBe(52)
    expect(prorate(start, 101, midpoint, utc, { ...options, rounding: 'ceil' })).toBe(51)
    expect(prorate(start, Number.MAX_SAFE_INTEGER, midpoint, utc, { ...options, rounding: 'floor' })).toBe(4503599627370495)
  })

  it('conserves the invoice amount for each rounding and time basis', () => {
    for (const rounding of ['floor', 'ceil', 'half-up', 'half-even'] as const) {
      for (const basis of ['calendar', 'elapsed'] as const) {
        const options = { rounding, basis }
        const used = prorate(start, 997, stop, ny, options)
        const credit = prorate(start, 997, stop, ny, { ...options, portion: 'remaining' })
        expect(used + credit).toBe(997)
      }
    }
  })

  it.each([1.5, -1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects invalid amount %s', amount => {
    expect(() => prorate(start, amount, stop, ny)).toThrow(WhennyError)
  })

  it.each(['rounding', 'portion', 'basis'])('rejects unknown %s policies even at the boundary', key => {
    expect(() => prorate(start, 100, start, ny, { [key]: 'invalid' })).toThrow(WhennyError)
  })
})
