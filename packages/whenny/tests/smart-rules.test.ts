import { describe, expect, it } from 'vitest'
import { whenny, createConfig, smart } from '../src'

describe('scoped date rules', () => {
  it('does not share nested defaults between empty scopes', () => {
    const a = createConfig({})
    const b = createConfig({})
    a.calendar.businessDays.length = 0
    a.smart.buckets[0].show = '[changed]'
    expect(b.calendar.businessDays).toHaveLength(5)
    expect(b.smart.buckets[0].show).toBe('[just now]')
  })
  it('keeps a snapshot of workweeks and nested rules while retaining callbacks', () => {
    const options = {
      calendar: { businessDays: ['friday'] as ['friday' | 'wednesday'] },
      smart: { buckets: [{ older: true, show: '[posted]' }] },
    }
    const shop = whenny.withConfig(options)
    options.calendar.businessDays[0] = 'wednesday'
    options.smart.buckets[0].show = '[changed]'
    const date = shop(new Date(2026, 1, 2, 12))
    expect(date.nextBusinessDay().format('dddd')).toBe('Friday')
    expect(date.smart({ from: date, for: 'UTC' })).toBe('posted')
  })

  it('checks the viewer’s calendar before falling back to elapsed time', () => {
    const reminders = whenny.withConfig({
      defaultTimezone: 'America/New_York',
      calendar: { holidays: ['2026-02-09'] },
      smart: {
        futureBuckets: [
          { when: c => !c.isBusinessDay, show: c => 'Closed ' + c.format('ddd') },
          { within: 1800, show: c => 'Starts in ' + Math.ceil(c.secondsUntil / 60) + ' min' },
          { within: 'tomorrow', show: '[Tomorrow at] h:mm A' },
          { older: true, show: 'MMM D' },
        ],
      },
    })
    const monday = reminders('2026-02-10T02:00Z')
    expect(monday.smart({ from: '2026-02-10T01:58Z' })).toBe('Closed Mon')
    expect(monday.smart({ from: '2026-02-10T01:58Z', for: 'UTC' })).toBe('Starts in 2 min')
    expect(monday.add(1, 'day').smart({ from: monday })).toBe('Tomorrow at 9:00 PM')
  })

  it('exposes signed calendar vs elapsed differences without treating callback output as tokens', () => {
    const config = createConfig({ smart: {
      buckets: [
        { within: 'yesterday', when: c => c.hour === 12, show: c => JSON.stringify(c) },
        { older: true, show: () => 'Do not reformat this message' },
      ],
    } })
    const from = '2026-03-08T16:00Z'
    const options = { config, from, for: 'America/New_York' }
    expect(JSON.parse(smart('2026-03-07T17:00Z', options))).toMatchObject({
      secondsUntil: -82800, daysUntil: -1, zone: 'America/New_York', weekday: 6, hour: 12, minute: 0,
    })
    expect(smart('2026-03-07T18:00Z', options)).toBe('Do not reformat this message')
  })
})
