import { describe, expect, it } from 'vitest'
import { createConfig } from '../src/config'
import { WhennyError } from '../src/errors'
import {
  addBusinessHours, businessHoursBetween, isOpen, nextClosing, nextOpening,
  type BusinessHours,
} from '../src/server/hours'

const ny = 'America/New_York'
const from = (iso: string) => new Date(iso)
const office = createConfig({})
const split = createConfig({
  hours: [{ open: '13:00', close: '17:00' }, { open: '09:00', close: '12:00' }],
  calendar: { holidays: ['2026-03-09'] },
})

describe('business hours', () => {
  it('defaults to 09:00 inclusive through 17:00 exclusive on business days', () => {
    expect(isOpen(from('2026-03-06T14:00Z'), ny, office)).toBe(true)
    expect(isOpen(from('2026-03-06T22:00Z'), ny, office)).toBe(false)
    expect(isOpen(from('2026-03-07T14:00Z'), ny, office)).toBe(false)
  })

  it('counts only the overlapping open time and preserves sign', () => {
    const a = from('2026-03-06T16:30Z')
    const b = from('2026-03-10T14:00Z')
    expect(businessHoursBetween(a, b, ny, split)).toBe(5.5)
    expect(businessHoursBetween(b, a, ny, split)).toBe(-5.5)
    expect(businessHoursBetween(a, a, ny, split)).toBe(0)
    expect(addBusinessHours(a, 5.5, ny, split)).toEqual(b)
    expect(addBusinessHours(b, -5.5, ny, split)).toEqual(a)
    expect(a.toISOString()).toBe('2026-03-06T16:30:00.000Z')
  })

  it('returns strictly later shift boundaries across lunch and holidays', () => {
    expect(nextOpening(from('2026-03-06T14:00Z'), ny, split)).toEqual(from('2026-03-06T18:00Z'))
    expect(nextClosing(from('2026-03-06T17:00Z'), ny, split)).toEqual(from('2026-03-06T22:00Z'))
    expect(nextOpening(from('2026-03-06T23:00Z'), ny, split)).toEqual(from('2026-03-10T13:00Z'))
    expect(isOpen(from('2026-03-09T15:00Z'), ny, split)).toBe(false)
  })

  it('lands on exact deadlines and snaps closed starts in the travel direction', () => {
    const lunch = from('2026-03-06T17:30Z')
    expect(addBusinessHours(lunch, 4, ny, split)).toEqual(from('2026-03-06T22:00Z'))
    expect(addBusinessHours(lunch, -3, ny, split)).toEqual(from('2026-03-06T14:00Z'))
    expect(addBusinessHours(lunch, 0, ny, split)).toEqual(lunch)
    expect(addBusinessHours(lunch, 0, ny, split)).not.toBe(lunch)
    expect(addBusinessHours(from('2026-03-06T14:01:00.321Z'), 0.25, ny, office))
      .toEqual(from('2026-03-06T14:16:00.321Z'))
  })

  it('supports a different shift per working weekday, including Saturday', () => {
    const team = createConfig({
      hours: { friday: { open: '08:00', close: '11:30' }, saturday: { open: '10:15', close: '14:00' } },
      calendar: { businessDays: ['thursday', 'friday', 'saturday'] },
    })
    expect(nextOpening(from('2026-03-05T00:00Z'), 'Asia/Kathmandu', team)).toEqual(from('2026-03-06T02:15Z'))
    expect(addBusinessHours(from('2026-03-06T05:15Z'), 1, 'Asia/Kathmandu', team))
      .toEqual(from('2026-03-07T05:00Z'))
  })

  it.each([
    ['2026-03-08T05:00Z', '2026-03-09T04:00Z', 23],
    ['2026-11-01T04:00Z', '2026-11-02T05:00Z', 25],
  ] as const)('counts actual elapsed hours on a DST Sunday beginning %s', (a, b, hours) => {
    const sunday = createConfig({ calendar: { businessDays: ['sunday'] }, hours: { open: '00:00', close: '24:00' } })
    expect(businessHoursBetween(from(a), from(b), ny, sunday)).toBe(hours)
    expect(addBusinessHours(from(a), hours, ny, sunday)).toEqual(from(b))
    expect(addBusinessHours(from(b), -hours, ny, sunday)).toEqual(from(a))
  })

  it('counts both occurrences of a repeated shift and neither minute of a nonexistent shift', () => {
    const fold = createConfig({ calendar: { businessDays: ['sunday'] }, hours: { open: '01:15', close: '01:45' } })
    const gap = createConfig({ calendar: { businessDays: ['sunday'] }, hours: { open: '02:15', close: '02:45' } })
    expect(businessHoursBetween(from('2026-11-01T04:00Z'), from('2026-11-01T09:00Z'), ny, fold)).toBe(1)
    expect(nextOpening(from('2026-11-01T05:30Z'), ny, fold)).toEqual(from('2026-11-01T06:15Z'))
    expect(nextOpening(from('2026-03-08T05:00Z'), ny, gap)).toEqual(from('2026-03-15T06:15Z'))
  })

  it('does not count a skipped civil date', () => {
    const a = from('2011-12-30T02:00Z') // Dec 29, 16:00 in Apia
    expect(addBusinessHours(a, 2, 'Pacific/Apia', office)).toEqual(from('2012-01-01T20:00Z'))
  })

  it('does not reopen at midnight between adjacent shifts', () => {
    const nights = createConfig({ hours: {
      monday: { open: '22:00', close: '24:00' },
      tuesday: { open: '00:00', close: '06:00' },
    } })
    const late = from('2026-03-02T23:00Z')
    expect(nextOpening(late, 'UTC', nights)).toEqual(from('2026-03-09T22:00Z'))
    expect(nextClosing(late, 'UTC', nights)).toEqual(from('2026-03-03T06:00Z'))
    expect(addBusinessHours(late, 2, 'UTC', nights)).toEqual(from('2026-03-03T01:00Z'))
  })

  it('merges touching intervals and honors the cutoff at millisecond precision', () => {
    const continuous = createConfig({ hours: [
      { open: '09:00', close: '12:00' }, { open: '12:00', close: '13:00' },
    ] })
    expect(nextClosing(from('2026-03-02T11:59Z'), 'UTC', continuous)).toEqual(from('2026-03-02T13:00Z'))
    expect(isOpen(from('2026-03-02T12:59:59.999Z'), 'UTC', continuous)).toBe(true)
    expect(isOpen(from('2026-03-02T13:00Z'), 'UTC', continuous)).toBe(false)
  })

  it.each([
    {}, [], { open: '9', close: '17:00' }, { open: '09:00', close: '08:00' },
    { open: '00:00', close: '24:01' }, { sunday: { open: '00:00', close: '09:00' } },
    [{ open: '09:00', close: '12:00' }, { open: '11:30', close: '14:00' }],
  ])('rejects malformed, overlapping or empty hours: %j', value => {
    expect(() => nextOpening(new Date(0), ny, createConfig({ hours: value as BusinessHours }))).toThrow(WhennyError)
  })

  it('fails fast on excessive and nonfinite requests', () => {
    expect(() => addBusinessHours(new Date(0), Infinity, ny, office)).toThrow(WhennyError)
    expect(() => addBusinessHours(new Date(0), 1e10, ny, office)).toThrow(WhennyError)
    expect(() => businessHoursBetween(new Date(0), new Date('2300-01-01'), ny, office)).toThrow(WhennyError)
  })
})
