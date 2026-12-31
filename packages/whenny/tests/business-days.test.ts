import { describe, expect, it } from 'vitest'
import { calendar } from '../src/calendar'
import { createConfig } from '../src/config'
import { WhennyError } from '../src/errors'
import type { DayOfWeek } from '../src/types'

describe('working calendars', () => {
  const yearEnd = createConfig({
    calendar: { holidays: ['2027-01-01', '2027-01-02', '2027-01-01'] },
  })

  it('uses the local holiday date even near midnight', () => {
    expect(calendar.isBusinessDay('2027-01-01T23:59:59', yearEnd)).toBe(false)
  })

  it('skips a holiday followed by a weekend across New Year', () => {
    expect(calendar.nextBusinessDay('2026-12-31T16:45:00', yearEnd))
      .toEqual(new Date(2027, 0, 4, 16, 45))
  })

  it('skips the same nonworking dates in reverse', () => {
    expect(calendar.previousBusinessDay('2027-01-04T09:00:00', yearEnd))
      .toEqual(new Date(2026, 11, 31, 9))
  })

  it('counts both endpoint dates even when the last clock time is earlier', () => {
    expect(calendar.businessDaysBetween('2027-01-04T17:00:00', '2027-01-05T08:00:00')).toBe(2)
  })

  it('excludes duplicate and weekend holidays only once', () => {
    expect(calendar.businessDaysBetween('2026-12-31T08:00:00', '2027-01-04T08:00:00', yearEnd)).toBe(2)
  })

  it('counts reversed ranges in calendar order', () => {
    expect(calendar.businessDaysBetween('2027-01-04T08:00:00', '2026-12-31T08:00:00', yearEnd)).toBe(2)
  })

  it('counts a single business day once', () => {
    expect(calendar.businessDaysBetween('2027-01-04T10:00:00', '2027-01-04T10:00:00')).toBe(1)
  })

  it('does not move a nonworking input for a zero shift', () => {
    const holiday = new Date(2027, 0, 1, 12)
    const result = calendar.addBusinessDays(holiday, 0, yearEnd)
    expect(result).toEqual(holiday)
    expect(result).not.toBe(holiday)
  })

  it('preserves wall time and the original input across a DST weekend', () => {
    const friday = new Date(2026, 2, 6, 12, 34, 56, 789)
    const result = calendar.addBusinessDays(friday, 1)
    expect(result).toEqual(new Date(2026, 2, 9, 12, 34, 56, 789))
    expect(friday).toEqual(new Date(2026, 2, 6, 12, 34, 56, 789))
  })

  it('excludes a nonworking start when moving backwards by a whole workweek', () => {
    expect(calendar.addBusinessDays('2027-01-03T09:00:00', -5, yearEnd))
      .toEqual(new Date(2026, 11, 25, 9))
  })

  it('continues past holidays that extend the search into another holiday', () => {
    const shop = createConfig({
      calendar: { businessDays: ['saturday'], holidays: ['2027-01-02', '2027-01-09'] },
    })
    expect(calendar.subtractBusinessDays('2027-01-16T10:00:00', 1, shop))
      .toEqual(new Date(2026, 11, 26, 10))
  })

  it('skips a leap-day holiday without shifting the next month', () => {
    const rules = createConfig({ calendar: { holidays: ['2024-02-29'] } })
    expect(calendar.addBusinessDays('2024-02-28T00:00:00', 1, rules))
      .toEqual(new Date(2024, 2, 1))
  })

  it('returns the fifth open date after a closed start, not the end of the seventh day', () => {
    expect(calendar.addBusinessDays('2027-01-03T12:00:00', 5))
      .toEqual(new Date(2027, 0, 8, 12))
  })

  it('shifts a large number of workweeks without accumulating DST drift', () => {
    const monday = new Date(2024, 0, 1, 12)
    expect(calendar.addBusinessDays(monday, 500_000))
      .toEqual(new Date(2024, 0, 1 + 700_000, 12))
  })

  it('counts large inclusive ranges of complete workweeks', () => {
    expect(calendar.businessDaysBetween(new Date(2024, 0, 1, 12), new Date(2024, 0, 700_000, 12)))
      .toBe(500_000)
  })

  it.each([NaN, Infinity, -Infinity, 0.5, -0.5])('rejects a shift of %s', amount => {
    expect(() => calendar.addBusinessDays('2026-01-05T12:00:00', amount)).toThrow(WhennyError)
  })

  it('rejects shifts outside the range of valid dates', () => {
    expect(() => calendar.addBusinessDays('2026-01-05T12:00:00', 100_000_000)).toThrow(WhennyError)
  })

  it.each([{ days: [] }, { days: ['monday', 'unknown'] }])('rejects invalid workweeks: $days', ({ days }) => {
    expect(() => {
      const rules = createConfig({ calendar: { businessDays: days as DayOfWeek[] } })
      calendar.isBusinessDay('2026-01-05T12:00:00', rules)
    }).toThrow(WhennyError)
  })

  it.each(['2027-02-29', '2027-01-01T12:00:00Z', 'not-a-date'])('rejects invalid holiday %s', holiday => {
    expect(() => {
      const rules = createConfig({ calendar: { holidays: [holiday] } })
      calendar.isBusinessDay('2027-01-05T12:00:00', rules)
    }).toThrow(WhennyError)
  })
})
