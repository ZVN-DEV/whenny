import { describe, expect, it } from 'vitest'
import { createConfig } from '../src/config'
import {
  format, formatDateTime, formatLong, formatShort, formatTime,
} from '../src/core/formatter'

describe('mixed format tokens', () => {
  const instant = new Date('2024-02-03T13:05:09.004Z')

  it.each([
    ['ddd D/M/YY', 'Sat 3/2/24'],
    ['H:m:s', '13:5:9'],
    ['hh:mm:ss.SSS a', '01:05:09.004 pm'],
    ['{hour12}:{minute}:{second}.{millisecond} {AMPM}', '1:05:09.004 PM'],
    ['[On] {weekday} [at] {time}', 'On Saturday at 1:05 PM'],
    ['[YYYY] YYYY [HH:mm] HH:mm', 'YYYY 2024 HH:mm 13:05'],
    ['[offset] ZZ {offset} {offsetShort}', 'offset +00:00 +00:00 +0'],
  ])('honors padding and literal text for %s', (template, expected) => {
    expect(format(instant, template, undefined, 'UTC')).toBe(expected)
  })

  it('honors the 24-hour configuration for legacy time fields', () => {
    const config = createConfig({ formats: { hour12: false } })
    expect(format(instant, '{time} ({hour})', config, 'UTC')).toBe('13:05 (13)')
  })

  it('distinguishes noon from midnight in both syntaxes', () => {
    const clocks = [0, 12].map(hour => {
      const date = new Date(Date.UTC(2024, 1, 3, hour))
      return format(date, 'H [=] {hour} A', undefined, 'UTC')
    })
    expect(clocks).toEqual(['0 = 12 AM', '12 = 12 PM'])
  })

  it('applies the requested zone to the short date across a day boundary', () => {
    expect(formatShort(instant, undefined, 'Pacific/Auckland')).toBe('Feb 4')
  })

  it('respects a custom long preset', () => {
    const config = createConfig({ formats: { presets: { long: 'D MMMM YYYY' } } })
    expect(formatLong(instant, config, 'UTC')).toBe('3 February 2024')
  })

  it('renders half-hour zone minutes in the time preset', () => {
    expect(formatTime(instant, undefined, 'Asia/Kolkata')).toBe('6:35 PM')
  })

  it('keeps the date and time in the same zone in the datetime preset', () => {
    expect(formatDateTime(instant, undefined, 'Pacific/Auckland')).toBe('Feb 4, 2:05 AM')
  })
})
