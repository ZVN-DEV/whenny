import { describe, expect, it } from 'vitest'
import { whenny, tz, fromTransfer, createTransfer, dayBounds, WhennyError } from '../src'

const ny = 'America/New_York'

describe('zoned time', () => {
  it('uses the correct occurrence of repeated hours and shortened hours', () => {
    const short = whenny.inZone('Australia/Lord_Howe', '2026-10-04T02:45')
    expect(short.startOf('hour').log).toBe('2026-10-04 02:30:00')
    expect(short.endOf('hour').log).toBe('2026-10-04 02:59:59')
    expect(whenny.inZone(ny, '2026-11-01T01:30-05:00').startOf('hour').toISO()).toBe('2026-11-01T06:00:00.000Z')
  })

  it('rejects nonexistent ISO dates rather than normalizing to March', () => {
    expect(() => whenny.inZone(ny, '2026-02-29')).toThrow(WhennyError)
    expect(() => whenny('2026-02-30T12:00Z')).toThrow(WhennyError)
  })

  it('uses the receiver zone for both comparison APIs', () => {
    const date = whenny.inZone(ny, '2027-01-01T02:30Z')
    expect(date.to('2026-12-31T14:00Z').isSame('day')).toBe(true)
  })

  it('does not return a weekend when the next workday was skipped', () => {
    const apia = whenny.inZone('Pacific/Apia', '2011-12-29T12:00')
    expect(apia.nextBusinessDay().sortable).toBe('2012-01-02')
  })
  it('keeps offsets, getters and formatter in agreement across month boundaries', () => {
    for (const zone of ['UTC', ny, 'Europe/London', 'Asia/Kathmandu', 'Asia/Tokyo', 'Pacific/Auckland']) {
      const reference = new Intl.DateTimeFormat('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
        hourCycle: 'h23', timeZone: zone, timeZoneName: 'longOffset',
      })
      for (let month = 0; month < 12; month++) {
        for (const day of [0, 1, 2, 15]) {
          for (const hour of [0, 2, 12, 18, 23]) {
            const time = Date.UTC(2026, month, day, hour, 30)
            const p = Object.fromEntries(reference.formatToParts(time).map(part => [part.type, part.value]))
            const d = whenny(time).inZone(zone)
            expect(d.offsetString).toBe(p.timeZoneName.replace('GMT', '') || '+00:00')
            expect(d.sortable).toBe(`${p.year}-${p.month}-${p.day}`)
            expect([d.year, d.month, d.day, d.hour, d.minute]).toEqual([+p.year, +p.month, +p.day, +p.hour, +p.minute])
          }
        }
      }
    }
  })

  it.each([
    [ny, '2026-03-08T16:00Z', '2026-03-08T05:00:00.000Z', 23],
    [ny, '2026-11-01T16:00Z', '2026-11-01T04:00:00.000Z', 25],
    [ny, '2027-01-01T02:30Z', '2026-12-31T05:00:00.000Z', 24],
    ['Australia/Lord_Howe', '2026-10-04T01:00Z', '2026-10-03T13:30:00.000Z', 23.5],
    ['America/Sao_Paulo', '2018-11-04T05:00Z', '2018-11-04T03:00:00.000Z', 23],
    ['Pacific/Apia', '2011-12-29T20:00Z', '2011-12-29T10:00:00.000Z', 24],
  ] as const)('uses the actual local day in %s at %s', (zone, date, midnight, hours) => {
    const expected = { start: new Date(midnight), end: new Date(Date.parse(midnight) + hours * 3600000 - 1) }
    const payload = createTransfer(date, { timezone: zone })
    const origin = whenny.fromTransfer(payload)
    expect(dayBounds({ date, for: zone })).toEqual(expected)
    expect(origin.startOf('day').toDate()).toEqual(expected.start)
    expect(origin.endOf('day').toDate()).toEqual(expected.end)
    expect(origin.utc().dayBoundsInOrigin()).toEqual(expected)
    expect(fromTransfer(payload).dayBoundsInOrigin()).toEqual(expected)
  })

  it('distinguishes elapsed time from calendar time across DST', () => {
    const noon = whenny('2026-03-07T17:00Z').inZone(ny)
    expect(noon.add(1, 'day').toISO()).toBe('2026-03-08T16:00:00.000Z')
    expect(noon.add(24, 'hours').hour).toBe(13)
    expect(noon.add(1, 'week').subtract(1, 'week').valueOf()).toBe(noon.valueOf())
    expect(noon.startOf('day', { in: 'Asia/Tokyo' }).toISO()).toBe('2026-03-07T15:00:00.000Z')
  })

  it('interprets ISO wall times in the requested zone, including gaps and folds', () => {
    expect(whenny.inZone(ny, '2026-03-08 02:30').toISO()).toBe('2026-03-08T07:30:00.000Z')
    expect(whenny.inZone(ny, '2026-11-01T01:30').toISO()).toBe('2026-11-01T05:30:00.000Z')
    expect(tz.inZone(ny, '2026-11-01T01:30-05:00').toISOString()).toBe('2026-11-01T06:30:00.000Z')
    expect(whenny.utc('2024-01-01 01:23').hour).toBe(1)
    expect(whenny.inZone(ny, '2026-02-01').log).toBe('2026-02-01 00:00:00')
    expect(dayBounds({ date: 0, for: 'UTC' }).start.getTime()).toBe(0)
    expect(() => tz.offset('Not/AZone')).toThrow(WhennyError)
  })
})
