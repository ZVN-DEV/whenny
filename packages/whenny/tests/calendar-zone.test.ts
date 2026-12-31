import { describe, expect, it } from 'vitest'
import { calendar, createConfig, whenny } from '../src'

describe('calendar time zones', () => {
  const ny = createConfig({ defaultTimezone: 'America/New_York' })
  const friday = '2026-03-07T01:30:00Z' // Friday at 20:30 in New York.
  const monday = '2026-03-10T00:30:00Z'

  it('uses the wrapper zone for calendar queries and shifts', () => {
    const date = whenny(friday).inZone('America/New_York')
    expect(calendar.isWeekend(date)).toBe(false)
    expect(calendar.isWeekday(date)).toBe(true)
    expect(calendar.isSameDay(date, '2026-03-06T15:00Z')).toBe(true)
    expect(calendar.add(date, 3, 'days')).toEqual(new Date(monday))
    const dec = whenny('2027-01-01T02:30Z').inZone('America/New_York')
    expect(calendar.isSameMonth(dec, '2026-12-01T12:00Z')).toBe(true)
    expect(calendar.isSameYear(dec, '2026-01-01T12:00Z')).toBe(true)
  })

  it('uses the configured calendar date and keeps wall time across DST', () => {
    expect(calendar.isBusinessDay(friday, ny)).toBe(true)
    expect(calendar.nextBusinessDay(friday, ny)).toEqual(new Date(monday))
    expect(calendar.previousBusinessDay(monday, ny)).toEqual(new Date(friday))
    expect(calendar.businessDaysBetween(friday, monday, ny)).toBe(2)
    expect(calendar.businessDaysBetween(monday, friday, ny)).toBe(2)
  })

  it('applies closures on the business calendar, not the host calendar', () => {
    const holiday = createConfig({
      defaultTimezone: 'America/New_York',
      calendar: { holidays: ['2026-03-06'] },
    })
    expect(calendar.isBusinessDay(friday, holiday)).toBe(false)
    expect(calendar.businessDaysBetween(friday, monday, holiday)).toBe(1)
  })

  it('uses configured day boundaries, including 23-hour days', () => {
    const dst = '2026-03-08T17:00:00Z'
    expect(calendar.startOf(dst, 'day', ny).toISOString()).toBe('2026-03-08T05:00:00.000Z')
    expect(calendar.endOf(dst, 'day', ny).toISOString()).toBe('2026-03-09T03:59:59.999Z')
  })

  it('uses a Whenny input zone unless an explicit calendar zone overrides it', () => {
    const date = whenny(friday).inZone('America/New_York')
    expect(calendar.isBusinessDay(date)).toBe(true)
    expect(calendar.nextBusinessDay(date)).toEqual(new Date(monday))
    expect(calendar.startOf(date, 'day')).toEqual(date.startOf('day').toDate())
    expect(calendar.endOf(date, 'week')).toEqual(date.endOf('week').toDate())
    expect(calendar.isBusinessDay(date, createConfig({ defaultTimezone: 'Asia/Tokyo' }))).toBe(false)
    expect(calendar.businessDaysBetween('2026-03-09T16:00:00Z', date)).toBe(2)
  })

  it('does not count the skipped Friday in Samoa, including when the target lies beyond it', () => {
    const rules = createConfig({ defaultTimezone: 'Pacific/Apia' })
    const thu = '2011-12-29T22:00:00Z'
    const mon = '2012-01-01T22:00:00Z'
    expect(calendar.nextBusinessDay(thu, rules)).toEqual(new Date(mon))
    expect(calendar.previousBusinessDay(mon, rules)).toEqual(new Date(thu))
    expect(calendar.addBusinessDays(thu, 2, rules).toISOString()).toBe('2012-01-02T22:00:00.000Z')
    expect(calendar.addBusinessDays(mon, -2, rules).toISOString()).toBe('2011-12-28T22:00:00.000Z')
    expect(calendar.businessDaysBetween(thu, mon, rules)).toBe(2)
    expect(whenny(thu).inZone('Pacific/Apia').addBusinessDays(1).toDate()).toEqual(new Date(mon))
    expect(whenny(mon).inZone('Pacific/Apia').subtractBusinessDays(1).toDate()).toEqual(new Date(thu))
  })
})
