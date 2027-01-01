import { afterEach, describe, expect, it, vi } from 'vitest'
import { configure, resetConfig, smart, whenny, WhennyError } from '../src'

const midnight = '2027-01-01T00:00:00Z'
const ny = 'America/New_York'

describe('request clock and server formatting', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    resetConfig()
  })

  it('gives the chained and standalone calls the same server policy without an explicit zone', () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const date = whenny(midnight)
    expect(date.smart({ from: date })).toBe(smart(midnight, { from: date }))
    expect(date.add(1, 'day').smart()).toBe('2027-01-02T00:00:00.000Z')
    expect(date.smartPayload({ from: date })).toMatchObject({ display: date.iso(), refreshIn: null })
    expect(warning).toHaveBeenCalledTimes(4)
    expect(date.utc().smart({ from: date })).toBe('just now')
    expect(date.local().smart({ from: date })).toBe('just now')
    expect(date.smart({ for: ny, from: date })).toBe('just now')
    expect(warning).toHaveBeenCalledTimes(4)
  })

  it('accepts an epoch snapshot and rejects invalid zones immediately', () => {
    const epoch = whenny.context({ timezone: 'UTC', now: 0 })
    expect(epoch.now().valueOf()).toBe(0)
    expect(epoch(60000).relative()).toBe('in 1 minute')
    expect(() => whenny.context({ timezone: 'Bad/Zone' })).toThrow(WhennyError)
    expect(() => whenny.context({ timezone: '' })).toThrow(WhennyError)
  })

  it('uses the previous existing day when a civil date was skipped', () => {
    const w = whenny.context({ timezone: 'Pacific/Apia', now: '2011-12-30T23:00Z' })
    expect(w.today().sortable).toBe('2011-12-31')
    expect(w.yesterday().sortable).toBe('2011-12-29')
    expect(w.tomorrow().sortable).toBe('2012-01-01')
  })

  it('uses a single holiday list for shifts, hours and recurring work', () => {
    const holidays = ['2026-03-09']
    const w = whenny.context({ timezone: ny, now: '2026-03-06T16:00', holidays })
    holidays.length = 0
    expect(w.now().nextBusinessDay().sortable).toBe('2026-03-10')
    expect(w.now().nextOpening().sortable).toBe('2026-03-10')
    expect(w(w.every('business day').next()).sortable).toBe('2026-03-10')
    expect(() => whenny.withConfig({ holidays, calendar: { holidays: [] } })).toThrow(WhennyError)
  })

  it('formats yesterday in the requested language and respects explicit labels', () => {
    const w = whenny.context({
      timezone: ny, now: '2026-03-09T14:00', locale: 'ES-mx', relative: { justNow: 'ahorita' },
    })
    expect(w.now().smart()).toBe('ahorita')
    expect(w('2026-03-08T16:00').smart()).toBe('Ayer a las 4:00 PM')
    expect(w('2026-03-10T16:00').smart()).toBe('Mañana a las 4:00 PM')
  })

  it('uses the schedule zone for local anchors and query endpoints, even across DST', () => {
    const w = whenny.context({ timezone: 'UTC', now: midnight })
    const schedule = w.every('daily', { from: '2026-03-07T23:00', timezone: ny }).at('8pm')
    expect(schedule.next()).toEqual(new Date('2026-03-09T00:00Z'))
    expect(schedule.between('2026-03-08', '2026-03-09')).toEqual([schedule.next()])
    expect(schedule.between('2026-03-08T00:00Z', '2026-03-09T00:00Z')).toEqual([new Date('2026-03-08T01:00Z')])
  })

  it('reads unqualified ISO inputs as local to this request, not its host', () => {
    const w = whenny.context({ timezone: ny, now: '2026-02-24T12:00' })
    expect(w.now().iso()).toBe('2026-02-24T17:00:00.000Z')
    expect(w('2026-02-24').hour).toBe(0)
    expect(w('2026-02-24T12:00').log).toBe('2026-02-24 12:00:00')
    expect(w('2026-02-24T12:00Z').hour).toBe(7)
    expect(w('2026-02-24T12:00').relative({ from: '2026-02-24T12:05' })).toBe('5 minutes ago')
    expect(w('2026-02-24T12:00').until('2026-02-24T13:00').durationMs).toBe(3600000)
  })

  it('captures the request instant once, and preserves it on every derived date', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(midnight))
    const w = whenny.context({ timezone: ny })
    const live = whenny.withConfig({ timezone: ny })
    vi.advanceTimersByTime(36 * 3600000)
    expect(live.now().valueOf()).toBe(Date.now())
    expect(w.now().toISO()).toBe('2027-01-01T00:00:00.000Z')
    expect(w.today().toISO()).toBe('2026-12-31T05:00:00.000Z')
    expect(w.now().add(5, 'minutes').utc().smart()).toBe('in 5 minutes')
    expect(w.now().subtract(1, 'hour').relative()).toBe('1 hour ago')
    expect(w.now().relative({ from: Date.now() })).toBe('2 days ago')
    expect(w.parse('tomorrow at 3pm')?.toISO()).toBe('2027-01-01T20:00:00.000Z')
    expect(w.parse('not a time')).toBeNull()
    expect(w.inZone('Asia/Tokyo').smart()).toBe('just now')
    expect(w.now().smartPayload().refreshIn).toBe(60)
  })

  it('keeps parallel tenants independent from global changes and input mutation', async () => {
    const now = new Date(midnight)
    const a = whenny.context({ timezone: ny, now, locale: 'es-MX' })
    const b = whenny.context({ timezone: 'Asia/Tokyo', now })
    now.setFullYear(1998)
    configure({ defaultTimezone: 'Pacific/Honolulu', styles: { md: '[changed]' } })
    const [left, right] = await Promise.all([a, b].map(async w => {
      await Promise.resolve()
      return [w.today().sortable, w.now().subtract(5, 'minutes').smart(), w.now().format('MMMM')]
    }))
    expect(left).toEqual(['2026-12-31', 'hace 5 minutos', 'Diciembre'])
    expect(right).toEqual(['2027-01-01', '5 minutes ago', 'January'])
    expect(a.now().localized({ month: 'long' })).toBe('diciembre')
    expect(b.now().md).toBe('Jan 1, 2027')
  })
})
