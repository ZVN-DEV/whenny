/**
 * Smart Formatting Tests
 *
 * Tests for context-aware date formatting.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { smart, smartFor, smartFrom } from '../src/smart'
import { defaultConfig } from '../src/config/defaults'
import { createConfig } from '../src/config'
import { discord, formal, github, minimal, slack, technical, twitter } from '../src/themes'
import type { WhennyConfig } from '../src/types'

// Create a test config with server timezone requirement disabled
const testConfig: WhennyConfig = {
  ...defaultConfig,
  server: {
    ...defaultConfig.server,
    requireTimezone: false,
    warnOnMissingTimezone: false,
  },
}

describe('smart', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-01-15T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // ─────────────────────────────────────────────────────────
  // PAST BUCKETS
  // ─────────────────────────────────────────────────────────

  describe('past dates', () => {
    it('should return "just now" for within a minute', () => {
      const date = new Date('2024-01-15T11:59:45Z')
      expect(smart(date, { for: 'UTC', config: testConfig })).toBe('just now')
    })

    it('should return relative time for within an hour', () => {
      const date = new Date('2024-01-15T11:30:00Z')
      expect(smart(date, { for: 'UTC', config: testConfig })).toBe('30 minutes ago')
    })

    it('should return time only for today', () => {
      const date = new Date('2024-01-15T09:30:00Z')
      const result = smart(date, { for: 'UTC', config: testConfig })
      expect(result).toMatch(/9:30\s*AM/i)
    })

    it('should return "Yesterday at {time}" for yesterday', () => {
      const date = new Date('2024-01-14T15:30:00Z')
      const result = smart(date, { for: 'UTC', config: testConfig })
      expect(result).toMatch(/Yesterday at/i)
    })

    it('should return weekday for within a week', () => {
      const date = new Date('2024-01-10T15:30:00Z') // Wednesday
      const result = smart(date, { for: 'UTC', config: testConfig })
      expect(result).toMatch(/Wednesday/i)
    })

    it('should return month and day for this year', () => {
      const date = new Date('2024-01-01T12:00:00Z')
      const result = smart(date, { for: 'UTC', config: testConfig })
      // Day may be padded (01) or unpadded (1) depending on format config
      expect(result).toMatch(/Jan 0?1/)
    })

    it('should return month, day, and year for older dates', () => {
      const date = new Date('2023-06-15T12:00:00Z')
      const result = smart(date, { for: 'UTC', config: testConfig })
      expect(result).toBe('Jun 15, 2023')
    })
  })

  // ─────────────────────────────────────────────────────────
  // FUTURE BUCKETS
  // ─────────────────────────────────────────────────────────

  describe('future dates', () => {
    it('should return "now" for immediate future', () => {
      const date = new Date('2024-01-15T12:00:30Z')
      expect(smart(date, { for: 'UTC', config: testConfig })).toBe('now')
    })

    it('should return relative time for within an hour', () => {
      const date = new Date('2024-01-15T12:30:00Z')
      expect(smart(date, { for: 'UTC', config: testConfig })).toBe('in 30 minutes')
    })

    it('should return "today at {time}" for later today', () => {
      const date = new Date('2024-01-15T18:00:00Z')
      const result = smart(date, { for: 'UTC', config: testConfig })
      expect(result).toMatch(/today at/i)
    })

    it('should return "tomorrow at {time}" for tomorrow', () => {
      const date = new Date('2024-01-16T15:30:00Z')
      const result = smart(date, { for: 'UTC', config: testConfig })
      expect(result).toMatch(/tomorrow at/i)
    })

    it('should return weekday for within a week', () => {
      const date = new Date('2024-01-19T15:30:00Z') // Friday
      const result = smart(date, { for: 'UTC', config: testConfig })
      expect(result).toMatch(/Friday/i)
    })

    it('should return month and day for this year', () => {
      const date = new Date('2024-06-15T12:00:00Z')
      const result = smart(date, { for: 'UTC', config: testConfig })
      expect(result).toBe('Jun 15')
    })

    it('should return month, day, and year for next year', () => {
      const date = new Date('2025-06-15T12:00:00Z')
      const result = smart(date, { for: 'UTC', config: testConfig })
      expect(result).toBe('Jun 15, 2025')
    })
  })

  // ─────────────────────────────────────────────────────────
  // WITH OPTIONS
  // ─────────────────────────────────────────────────────────

  describe('with options', () => {
    it('should accept timezone option', () => {
      const date = new Date('2024-01-15T09:30:00Z')
      const result = smart(date, { for: 'America/New_York', config: testConfig })
      expect(result).toBe('4:30 AM')
    })

    it('should accept from option', () => {
      const date = new Date('2024-01-15T10:00:00Z')
      const from = new Date('2024-01-15T10:05:00Z')
      const result = smart(date, { from, config: testConfig })
      expect(result).toBe('5 minutes ago')
    })
  })

  // ─────────────────────────────────────────────────────────
  // INPUT TYPES
  // ─────────────────────────────────────────────────────────

  describe('input types', () => {
    it('should accept Date object', () => {
      const date = new Date('2024-01-15T11:55:00Z')
      expect(typeof smart(date, { for: 'UTC', config: testConfig })).toBe('string')
    })

    it('should accept ISO string', () => {
      expect(typeof smart('2024-01-15T11:55:00Z', { config: testConfig })).toBe('string')
    })

    it('should accept timestamp', () => {
      const timestamp = new Date('2024-01-15T11:55:00Z').getTime()
      expect(typeof smart(timestamp, { config: testConfig })).toBe('string')
    })
  })
})

describe('smartFor', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-01-15T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should format for specific timezone', () => {
    const date = new Date('2024-01-15T15:00:00Z')
    const result = smartFor(date, 'America/New_York', { config: testConfig })
    expect(result).toBe('today at 10:00 AM')
  })
})

describe('smart reference and display zone', () => {
  const forNY = { for: 'America/New_York' }

  it('uses configured zones on the server, with per-call zones taking priority', () => {
    const config = createConfig({ defaultTimezone: 'America/New_York' })
    const date = '2024-12-31T22:00:00Z'
    const from = '2025-01-01T02:00:00Z'
    expect(smart(date, { from, config })).toBe('5:00 PM')
    expect(smart(date, { from, config, for: 'UTC' })).toBe('Yesterday at 10:00 PM')
  })

  it('accepts legacy yesterday in future buckets', () => {
    const config = createConfig({
      smart: { futureBuckets: [{ within: 'yesterday', show: '[next day]' }, { older: true, show: '[later]' }] },
    })
    expect(smartFrom(86400000, 0, { config, for: 'UTC' })).toBe('next day')
  })

  it('preserves server fallback warnings when no zone is supplied', () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      expect(smart(0, { config: defaultConfig })).toBe('1970-01-01T00:00:00.000Z')
      expect(warning).toHaveBeenCalledOnce()
      expect(warning).toHaveBeenCalledWith(expect.stringContaining('timezone context'))
    } finally {
      warning.mockRestore()
    }
  })

  it('honors exact numeric cutoffs and explicit tomorrow rules in a scoped config', () => {
    const config = createConfig({
      smart: {
        buckets: [{ within: 90, show: '[fresh]' }, { older: true, show: 'relative' }],
        futureBuckets: [
          { within: 300, show: '[starting soon]' },
          { within: 'tomorrow', show: '[next day]' },
          { older: true, show: '[later]' },
        ],
      },
    })
    const opts = { config, for: 'UTC' }
    expect(smartFrom(-89999, 0, opts)).toBe('fresh')
    expect(smartFrom(-90000, 0, opts)).toBe('1 minute ago')
    expect(smartFrom(299999, 0, opts)).toBe('starting soon')
    expect(smartFrom(300000, 0, opts)).toBe('later')
    expect(smartFrom(86400000, 0, opts)).toBe('next day')
    expect(smartFrom(172800000, 0, opts)).toBe('later')
  })

  it.each([NaN, Infinity, -1, 0])('rejects invalid numeric cutoff %s', within => {
    expect(() => createConfig({ smart: { buckets: [{ within, show: '[bad]' }] } })).toThrow(/INVALID_CONFIG/)
    expect(() => createConfig({ smart: { futureBuckets: [{ within, show: '[bad]' }] } })).toThrow(/INVALID_CONFIG/)
  })

  it('does not reuse an out-of-range rule as an implicit catch-all', () => {
    const config = createConfig({ smart: { buckets: [{ within: 10, show: '[fresh]' }] } })
    expect(smartFrom(-10000, 0, { config, for: 'UTC' })).toBe('1969-12-31T23:59:50.000Z')
  })

  it('applies custom rules in order even when overlapping', () => {
    const config = createConfig({
      smart: {
        buckets: [
          { within: 120, show: '[two minutes]' },
          { within: 'minute', show: '[one minute]' },
          { older: true, show: '[old]' },
        ],
      },
    })
    expect(smartFrom(-30000, 0, { config, for: 'UTC' })).toBe('two minutes')
  })

  it('interprets relative buckets in the requested zone', () => {
    const config = createConfig({ smart: { buckets: [{ older: true, show: 'relative' }] } })
    const date = '2026-01-01T22:00:00Z'
    const from = '2026-01-03T01:00:00Z'
    expect(smartFrom(date, from, { config, for: 'UTC' })).toBe('2 days ago')
    expect(smartFrom(date, from, { config, for: 'Asia/Tokyo' })).toBe('yesterday')
  })

  it('uses the supplied reference, not the system clock, for calendar buckets', () => {
    const from = '2001-02-06T14:00:00Z'
    expect(smartFrom('2001-02-05T11:00:00Z', from, { for: 'UTC' })).toBe('Yesterday at 11:00 AM')
    expect(smartFrom('2001-02-06T18:00:00Z', from, { for: 'UTC' })).toBe('today at 6:00 PM')
    expect(smartFrom('2001-02-07T11:00:00Z', from, { for: 'UTC' })).toBe('tomorrow at 11:00 AM')
  })

  it('accepts epoch zero and distinguishes past and future sub-second instants', () => {
    expect(smartFrom(1, 0, forNY)).toBe('now')
    expect(smartFrom(-1, 0, forNY)).toBe('just now')
    expect(smartFrom(-59999, 0, forNY)).toBe('just now')
    expect(smartFrom(-60000, 0, forNY)).toBe('1 minute ago')
    expect(smartFrom(60000, 0, forNY)).toBe('in 1 minute')
  })

  it('uses the viewer’s day even across a UTC year boundary', () => {
    const date = '2024-12-31T22:00:00Z'
    const from = '2025-01-01T02:00:00Z'
    expect(smartFrom(date, from, forNY)).toBe('5:00 PM')
    expect(smartFrom(date, from, { for: 'UTC' })).toBe('Yesterday at 10:00 PM')
    expect(smartFrom(date, from, { for: 'Asia/Tokyo' })).toBe('7:00 AM')
    expect(smartFrom('2024-12-01T15:00:00Z', from, forNY)).toBe('Dec 1')
    expect(smartFrom('2024-12-01T15:00:00Z', from, { for: 'UTC' })).toBe('Dec 1, 2024')
  })

  it('recognizes adjacent dates even across the spring and fall clock changes', () => {
    expect(smartFrom('2024-03-09T23:00:00Z', '2024-03-11T03:00:00Z', forNY)).toBe('Yesterday at 6:00 PM')
    expect(smartFrom('2024-11-03T04:30:00Z', '2024-11-04T04:30:00Z', forNY)).toBe('12:30 AM')
  })

  it('compares calendar days across leap day with the supplied zone', () => {
    const leapDay = '2024-02-29T03:00:00Z'
    const march = '2024-03-01T02:00:00Z'
    expect(smartFrom(leapDay, march, forNY)).toBe('Yesterday at 10:00 PM')
    expect(smartFrom(march, leapDay, { for: 'Asia/Tokyo' })).toBe('tomorrow at 11:00 AM')
    expect(smartFrom('2024-02-28T08:00:00Z', march, { for: 'UTC' })).toBe('Wednesday at 8:00 AM')
  })

  it.each([
    [slack, 'Wednesday'],
    [formal, 'Wednesday at 12:00 PM'],
    [discord, '02/28/2024 12:00 PM'],
    [minimal, '2d ago'],
    [twitter, '2d'],
    [github, '2 days ago'],
  ] as const)('honors the selected zone for theme case %#', (config, expected) => {
    const date = '2024-02-28T03:00:00Z'
    const from = '2024-03-01T03:00:00Z'
    expect(smartFrom(date, from, { config, for: 'Asia/Tokyo' })).toBe(expected)
  })

  it('reports the actual UTC offset for past and future technical timestamps', () => {
    const date = '2024-01-15T12:00:00Z'
    expect(smartFrom(date, date, { config: technical, for: 'UTC' })).toBe('2024-01-15T12:00:00+00:00')
    for (const from of ['2024-01-10T12:00:00Z', '2024-01-20T12:00:00Z']) {
      expect(smartFrom(date, from, { config: technical, ...forNY })).toBe('2024-01-15T07:00:00-05:00')
    }
  })

  it('does not reuse past labels for raw themes without future rules', () => {
    const from = '2001-02-06T14:00:00Z'
    expect(smartFrom('2001-02-07T20:00:00Z', from, { ...forNY, config: slack })).toBe('tomorrow at 3:00 PM')
    expect(smartFrom('2001-02-06T14:12:00Z', from, { ...forNY, config: slack })).toBe('in 12 min')
    expect(smartFrom('2001-02-06T13:48:00Z', from, { ...forNY, config: slack })).toBe('12 min')
  })

  it('preserves custom future rules and handles an empty rule list', () => {
    const config = { ...testConfig, smart: { buckets: [], futureBuckets: [{ older: true, show: '[upcoming]' }] } }
    expect(smartFrom(1, 0, { config })).toBe('upcoming')
    expect(smartFrom(-1, 0, { config })).toBe('1969-12-31T23:59:59.999Z')
  })

  it('honors the server fallback and formats UTC as UTC', () => {
    const config = { ...defaultConfig, server: { ...defaultConfig.server, warnOnMissingTimezone: false } }
    const date = '2024-01-15T20:00:00Z'
    expect(smart(date, { config })).toBe('2024-01-15T20:00:00.000Z')
    config.server.fallbackFormat = 'utc'
    expect(smart(date, { config })).toBe('Jan 15, 2024 8:00 PM UTC')
  })
})
