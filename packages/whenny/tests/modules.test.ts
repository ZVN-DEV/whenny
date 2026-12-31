import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  compare, createConfig, duration, executeMcpTool, getMcpTools, mcpManifest,
  parseDate, trySafe, WhennyError,
} from '../src'

describe('compact duration presets', () => {
  it.each([
    [5, '5s'], [61, '1m'], [3605, '1h 0m'], [3665, '1h 1m'],
  ] as const)('keeps seconds in brief form only below one minute (%is)', (value, expected) => {
    expect(duration(value).brief()).toBe(expected)
  })

  it.each([
    [0, '0s'], [59, '59s'], [120, '2m'], [7199, '1h'],
  ] as const)('keeps only the largest unit for %is', (value, expected) => {
    expect(duration(value).minimal()).toBe(expected)
  })

  it('uses total hours rather than wrapping a timer at midnight', () => {
    expect(duration(86461).timer()).toBe('24:01:01')
  })
})

describe('comparison rules', () => {
  const config = createConfig({ compare: { before: '{time} early', after: '{time} late' } })

  it('substitutes the distance into the requested before template', () => {
    expect(compare(0, 120000, config).smart()).toBe('2 minutes early')
  })

  it('uses the after template when the order is reversed', () => {
    expect(compare(120000, 0, config).smart()).toBe('2 minutes late')
  })
})

describe('non-throwing results', () => {
  it('preserves a successful epoch value', () => {
    expect(trySafe(() => parseDate(0).getTime())).toEqual({ ok: true, value: 0 })
  })

  it('preserves an existing typed error', () => {
    const original = new WhennyError('INVALID_DATE', 'Invalid start date')
    const result = trySafe(() => { throw original })
    expect(!result.ok && result.error).toBe(original)
  })

  it('converts an ordinary failure to a typed parse failure', () => {
    const result = trySafe(() => { throw new Error('Bad date') })
    expect(result).toMatchObject({ ok: false, error: { name: 'WhennyError', code: 'PARSE_FAILED' } })
  })

  it('serializes actionable context and custom hints', () => {
    const context = { operation: 'booking' }
    const hints = ['Pick a date']
    const error = new WhennyError('INVALID_DATE', 'Missing date', context, hints)
    expect(JSON.parse(JSON.stringify(error))).toMatchObject({ code: 'INVALID_DATE', context, hints })
  })
})

describe('MCP adapter contracts', () => {
  const date = '2024-01-05T12:00:00'
  const utc = '2024-01-05T12:00:00.000Z'
  afterEach(() => { vi.useRealTimers() })

  it('lists the public tools in the manifest', () => {
    expect(getMcpTools()).toEqual(mcpManifest.tools)
  })

  it('constructs a date in the requested display zone', () => {
    expect(executeMcpTool('whenny', { date: utc, timezone: 'Asia/Tokyo' })).toMatchObject({
      clock: '9:00 PM',
    })
  })

  it.each([
    ['xs', '1/5'], ['sm', 'Jan 5'], ['md', 'Jan 5, 2024'], ['lg', 'January 5th, 2024'],
    ['xl', 'Friday, January 5th, 2024'], ['clock', '12:00 PM'],
    ['sortable', '2024-01-05'], ['log', '2024-01-05 12:00:00'],
  ])('formats a local date using the %s style', (style, expected) => {
    expect(executeMcpTool('format_datewind', { date, style })).toBe(expected)
  })

  it('formats a recent timestamp against the current clock', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-01-05T12:05:00Z'))
    expect(executeMcpTool('format_smart', { date: utc, timezone: 'UTC' })).toBe('5 minutes ago')
  })

  it('respects an explicit relative reference', () => {
    const from = '2024-01-05T11:50:00Z'
    expect(executeMcpTool('format_relative', { date: utc, from })).toBe('in 10 minutes')
  })

  it.each([
    ['long', '1 hour, 1 minute, 1 second'], ['compact', '1h 1m 1s'], ['brief', '1h 1m'],
    ['timer', '01:01:01'], ['clock', '1:01:01'], ['minimal', '1h'], ['human', 'about 1 hour'],
  ])('formats seconds using %s', (style, expected) => {
    expect(executeMcpTool('format_duration', { seconds: 3661, style })).toBe(expected)
  })

  it.each([
    ['smart', '1 day after'], ['days', 1], ['hours', 24], ['minutes', 1440], ['seconds', 86400],
  ] as const)('compares instants in %s', (unit, expected) => {
    const params = { dateA: '2024-01-06T12:00:00Z', dateB: utc, unit }
    expect(executeMcpTool('compare_dates', params)).toBe(expected)
  })

  it('recognizes a Saturday', () => {
    expect(executeMcpTool('calendar_check', { date: '2024-01-06T12:00:00', check: 'isWeekend' })).toBe(true)
  })

  it('skips a weekend and returns the resulting instant as ISO', () => {
    expect(executeMcpTool('add_business_days', { date, days: 1 })).toBe(new Date(2024, 0, 8, 12).toISOString())
  })

  it('uses a supplied reference for natural language', () => {
    expect(executeMcpTool('parse_natural', { expression: 'in 2 hours', from: utc })).toBe('2024-01-05T14:00:00.000Z')
  })

  it('preserves the instant and local zone in a transfer', () => {
    expect(executeMcpTool('create_transfer', { date: utc, timezone: 'Asia/Tokyo' })).toEqual({
      iso: utc, originZone: 'Asia/Tokyo', originOffset: 540,
    })
  })
})
