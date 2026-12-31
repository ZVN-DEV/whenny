import { afterEach, describe, it, expect } from 'vitest'
import { whenny, configure, resetConfig, calendar, WhennyError } from '../src'

const ny = 'America/New_York'

describe('fluent calendar operations', () => {
  afterEach(resetConfig)

  it('supports scoped workweeks without changing the original or global defaults', () => {
    const shop = whenny.withConfig({
      defaultTimezone: ny,
      calendar: { weekStartsOn: 'monday', businessDays: ['monday', 'friday', 'saturday'], holidays: ['2026-02-07'] },
    })
    const date = shop('2026-02-06T17:00Z')
    expect(date.isBusinessDay()).toBe(true)
    expect(date.nextBusinessDay().log).toBe('2026-02-09 12:00:00')
    expect(date.addBusinessDays(2).sortable).toBe('2026-02-13')
    expect(date.nextBusinessDay().previousBusinessDay().valueOf()).toBe(date.valueOf())
    expect(date.startOf('week').sortable).toBe('2026-02-02')
    expect(date.endOf('week').log).toBe('2026-02-08 23:59:59')
    expect(date.sortable).toBe('2026-02-06')
    expect(whenny.utc('2026-02-06').addBusinessDays(2).sortable).toBe('2026-02-10')
  })

  it('honors a configured zone, week start and explicit overrides', () => {
    configure({ defaultTimezone: ny, calendar: { weekStartsOn: 'monday' } })
    const date = whenny('2026-12-31T12:00Z')
    expect(date.zone).toBe(ny)
    expect(date.startOf('week').xl).toBe('Monday, December 28th, 2026')
    expect(date.startOf('week').toDate()).toEqual(calendar.startOf(date, 'week'))
    expect(date.startOf('week').clock).toBe('12:00 AM')
    expect(date.utc().hour).toBe(12)
    expect(date.hour).toBe(7)
  })

  it('separates elapsed hours from civil days for signed differences', () => {
    const date = whenny.inZone(ny, '2026-03-07T12:00')
    const tomorrow = date.add(1, 'day')
    expect(tomorrow.diff(date, 'hours')).toBe(23)
    expect(date.diff(tomorrow, 'days')).toBe(-1)
    expect(date.diff(date.add(90, 'minutes'), 'hour', true)).toBe(-1.5)
    expect(date.diff(date.add(90, 'minutes'), 'hour')).toBe(-1)
    expect(date.diff(date.add(1, 'second'))).toBe(-1000)
    expect(date.diff(date.add(1, 'day'), 'week')).toBe(0)
  })

  it('counts calendar months and quarters without 30-day approximations', () => {
    const morning = whenny.utc('2026-01-15T12:00')
    const afternoon = whenny.utc('2026-02-15T14:00')
    expect(morning.diff(afternoon, 'month', true)).toBe(-afternoon.diff(morning, 'month', true))
    const jan = whenny.utc('2024-01-31')
    const feb = jan.add(1, 'month')
    expect(feb.daysInMonth()).toBe(29)
    expect(feb.isLeapYear()).toBe(true)
    expect(feb.add(1, 'year').isLeapYear()).toBe(false)
    expect(feb.diff(jan, 'month')).toBe(1)
    expect(jan.diff(feb, 'month')).toBe(-1)
    expect(feb.diff(jan, 'year', true)).toBeCloseTo(1 / 12)
    expect(jan.add(1, 'quarter').quarter()).toBe(2)
    expect(jan.add(1, 'quarter').diff(jan, 'quarters')).toBe(1)
    expect(jan.startOf('quarter').sortable).toBe('2024-01-01')
    expect(jan.endOf('quarter').log).toBe('2024-03-31 23:59:59')
    expect(jan.format('[Q]Q Qo X x')).toBe(`Q1 1st ${jan.unix()} ${jan.valueOf()}`)
  })

  it('compares at the requested precision in the receiver zone', () => {
    const date = whenny.inZone(ny, '2026-12-31T21:30:00')
    const start = '2026-12-31T14:00Z'
    const end = '2027-01-01T06:00Z'
    expect(date.isSame(start, 'day')).toBe(true)
    expect(date.isSame(start, 'hour')).toBe(false)
    expect(date.isBefore(end)).toBe(true)
    expect(date.isAfter(start, 'day')).toBe(false)
    expect(date.isSameOrAfter(start, 'day')).toBe(true)
    expect(date.isSameOrBefore(end, 'day')).toBe(true)
    expect(date.isBetween(start, end)).toBe(true)
    expect(date.isBetween(start, end, 'day')).toBe(false)
    expect(date.isBetween(start, end, 'day', '[)')).toBe(true)
    expect(date.isBetween(date, date, undefined, '[]')).toBe(true)
    expect(date.isBetween(date, date)).toBe(false)
    expect(date.startOf('hour').log).toBe('2026-12-31 21:00:00')
    expect(date.endOf('minute').second).toBe(59)
    expect(date.endOf('second').millisecond).toBe(999)
    expect(() => date.diff(start, 'fortnight' as never)).toThrow(WhennyError)
  })
})
