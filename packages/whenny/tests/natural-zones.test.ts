import { describe, expect, it } from 'vitest'
import { createConfig } from '../src/config'
import { parse, parseWithInfo, suggest } from '../src/natural'

describe('natural expressions in a selected calendar', () => {
  const from = new Date('2027-01-01T02:30:00.123Z')
  const ny = { from, timezone: 'America/New_York' }

  it.each([
    ['today', '2026-12-31T05:00:00.000Z'],
    ['yesterday', '2026-12-30T05:00:00.000Z'],
    ['tomorrow at 3pm', '2027-01-01T20:00:00.000Z'],
    ['tonight', '2027-01-01T02:00:00.000Z'],
    ['last friday', '2026-12-25T05:00:00.000Z'],
    ['next friday at 12am', '2027-01-01T05:00:00.000Z'],
    ['next friday at 05:30', '2027-01-01T10:30:00.000Z'],
    ['next friday at 5:30', '2027-01-01T22:30:00.000Z'],
    ['next month', '2027-01-01T05:00:00.000Z'],
    ['end of year', '2027-01-01T04:59:59.999Z'],
    ['start of next month', '2027-01-01T05:00:00.000Z'],
    ['end of next month', '2027-02-01T04:59:59.999Z'],
    ['last year', '2025-01-01T05:00:00.000Z'],
    ['in 1 month', '2027-02-01T02:30:00.123Z'],
    ['1 month ago', '2026-12-01T02:30:00.123Z'],
  ])('resolves %s in New York across New Year', (text, expected) => {
    expect(parse(text, ny)?.toISOString()).toBe(expected)
    expect(from.toISOString()).toBe('2027-01-01T02:30:00.123Z')
  })

  it('uses configured defaults and per-call overrides throughout nested parsing', () => {
    const config = createConfig({ defaultTimezone: ny.timezone, natural: { morning: 8 } })
    expect(parse('tomorrow morning', { from, config })?.toISOString()).toBe('2027-01-01T13:00:00.000Z')
    expect(parse('tomorrow morning', { from, config, timezone: 'Asia/Tokyo' })?.toISOString())
      .toBe('2027-01-01T23:00:00.000Z')
    expect(suggest('friday', ny)).toEqual([new Date('2027-01-01T05:00:00Z')])
  })

  it('keeps elapsed and civil shifts distinct during DST changes', () => {
    const options = { timezone: ny.timezone, from: new Date('2026-03-07T17:00:00Z') }
    expect(parse('in 24 hours', options)?.toISOString()).toBe('2026-03-08T17:00:00.000Z')
    expect(parse('in 1 day', options)?.toISOString()).toBe('2026-03-08T16:00:00.000Z')
    expect(parse('tomorrow at 2:30am', options)?.toISOString()).toBe('2026-03-08T07:30:00.000Z')
    const fall = { timezone: ny.timezone, from: new Date('2026-10-31T16:00:00Z') }
    expect(parse('tomorrow at 1:30am', fall)?.toISOString()).toBe('2026-11-01T05:30:00.000Z')
    expect(parse('in 1 day', fall)?.toISOString()).toBe('2026-11-01T17:00:00.000Z')
  })

  it('uses the configured week for this weekday, relative weeks and boundaries', () => {
    const config = createConfig({ calendar: { weekStartsOn: 'monday' } })
    const options = { ...ny, config }
    expect(parse('this sunday', options)?.toISOString()).toBe('2027-01-03T05:00:00.000Z')
    expect(parse('this sunday', ny)?.toISOString()).toBe('2026-12-27T05:00:00.000Z')
    expect(parse('next week', options)?.toISOString()).toBe('2027-01-04T05:00:00.000Z')
    expect(parse('last week', options)?.toISOString()).toBe('2026-12-21T05:00:00.000Z')
    expect(parse('start of week', options)?.toISOString()).toBe('2026-12-28T05:00:00.000Z')
    expect(parse('end of week at 10am', options)?.toISOString()).toBe('2027-01-03T15:00:00.000Z')
  })

  it('includes holidays and configured workdays when parsing business dates', () => {
    const config = createConfig({ calendar: { holidays: ['2027-01-01'] } })
    const options = { ...ny, config }
    expect(parse('next business day', options)?.toISOString()).toBe('2027-01-04T05:00:00.000Z')
    expect(parse('next business day at 3pm', options)?.toISOString()).toBe('2027-01-04T20:00:00.000Z')
    expect(parse('in 3 business days', options)?.toISOString()).toBe('2027-01-07T02:30:00.123Z')
    expect(parse('1 business day ago', options)?.toISOString()).toBe('2026-12-31T02:30:00.123Z')
    const shop = createConfig({ calendar: { businessDays: ['saturday'] } })
    expect(parse('next business day', { ...ny, config: shop })?.toISOString()).toBe('2027-01-02T05:00:00.000Z')
  })

  it('keeps confidence metadata and rejects impossible clock readings', () => {
    expect(parseWithInfo('Friday', ny)).toMatchObject({ confident: false, matched: 'friday' })
    expect(parseWithInfo('a few hours ago', ny)).toMatchObject({
      confident: false, date: new Date('2026-12-31T23:30:00.123Z'),
    })
    expect(parse('today at 14pm', ny)).toBeNull()
    expect(parse('tomorrow at 0am', ny)).toBeNull()
    expect(parse('tomorrow at 24:01', ny)).toBeNull()
  })
})
