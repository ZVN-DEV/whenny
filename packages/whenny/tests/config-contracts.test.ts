import { afterEach, describe, expect, it } from 'vitest'
import {
  configure, createConfig, defineConfig, en, formatPreset, getConfig, getLocale,
  locales, registerLocale, relative, resetConfig, whenny,
} from '../src'
import { casual, discord, formal, github, minimal, slack, technical, twitter } from '../src/themes'

describe('configuration lifetime', () => {
  afterEach(resetConfig)

  it('preserves sibling presets when overriding the short date', () => {
    const config = defineConfig({ formats: { presets: { short: 'DD/MM' } } })
    expect(formatPreset(new Date(2026, 0, 5), 'long', config)).toBe('January 5, 2026')
  })

  it('keeps scoped formatting separate from the application defaults', () => {
    configure({ relative: { justNow: 'global' } })
    createConfig({ relative: { justNow: 'local' } })
    expect(getConfig().relative.justNow).toBe('global')
  })

  it('replaces the workweek rather than appending custom days to the default', () => {
    const config = createConfig({ calendar: { businessDays: ['saturday'] } })
    expect(config.calendar.businessDays).toEqual(['saturday'])
  })

  it('keeps the original style on an existing date when defaults change', () => {
    configure({ styles: { md: 'D MMM' } })
    const date = whenny(new Date(2024, 1, 29, 12))
    resetConfig()
    expect(date.md).toBe('29 Feb')
  })
})

describe('relative theme vocabulary', () => {
  const from = new Date(2026, 0, 15, 12).getTime()
  // Sample each unit without straddling a threshold.
  const seconds = [45, 120, 7200, 2 * 86400, 14 * 86400, 60 * 86400, 730 * 86400]
  const past = ['45 seconds ago', '2 minutes ago', '2 hours ago', '2 days ago', '2 weeks ago', '2 months ago', '2 years ago']
  const future = ['in 45 seconds', 'in 2 minutes', 'in 2 hours', 'in 2 days', 'in 2 weeks', 'in 2 months', 'in 2 years']
  const short = ['45s', '2m', '2h', '2d', '2w', '2mo', '2y']
  const terse = ['now', ...short.slice(1)]
  const chat = ['just now', '2 min', '2 hr', ...short.slice(3)]

  describe.each([
    { name: 'casual', config: casual, before: past, after: future },
    { name: 'formal', config: formal, before: past, after: future },
    { name: 'discord', config: discord, before: ['just now', ...past.slice(1)], after: future },
    { name: 'github', config: github, before: ['now', ...past.slice(1)], after: future },
    { name: 'slack', config: slack, before: chat, after: ['soon', ...chat.slice(1).map(s => 'in ' + s)] },
    { name: 'twitter', config: twitter, before: terse, after: terse },
    { name: 'minimal', config: minimal, before: short.map(s => s + ' ago'), after: short.map(s => 'in ' + s) },
    { name: 'technical', config: technical, before: short.map(s => '-' + s), after: short.map(s => '+' + s) },
  ])('$name', ({ config, before, after }) => {
    it('uses the past labels from seconds through years', () => {
      expect(seconds.map(s => relative(from - s * 1000, { from, config }))).toEqual(before)
    })
    it('uses the future labels from seconds through years', () => {
      expect(seconds.map(s => relative(from + s * 1000, { from, config }))).toEqual(after)
    })
  })
})

describe('locale registry', () => {
  it('falls back to a matching language before English', () => {
    expect(getLocale('fr-CA').minutesAgo(5)).toBe('il y a 5 minutes')
  })

  it('falls back to English for an unknown language', () => {
    expect(getLocale('zz').minutesAgo(1)).toBe('1 minute ago')
  })

  it('prefers an exact custom regional override', () => {
    try {
      registerLocale('en-TEST', { ...en, justNow: 'this instant' })
      expect(getLocale('en-TEST').justNow).toBe('this instant')
    } finally {
      delete locales['en-TEST']
    }
  })

  describe.each([
    ['en-US', 'in 3 minutes'], ['es-MX', 'en 3 minutos'], ['fr-FR', 'dans 3 minutes'],
    ['de-DE', 'in 3 Minuten'], ['ja-JP', '3分後'], ['zh-CN', '3分钟后'],
    ['pt-BR', 'em 3 minutos'], ['it-IT', 'tra 3 minuti'], ['ko-KR', '3분 후'], ['ar-EG', 'خلال 3 دقائق'],
  ])('%s', (code, expected) => {
    const locale = getLocale(code)

    it('uses the regional language for upcoming minutes', () => {
      expect(locale.inMinutes(3)).toBe(expected)
    })

    it('distinguishes every relative unit and direction without dropping its quantity', () => {
      for (const n of [1, 2, 5, 12]) {
        const labels = [
          locale.secondsAgo(n), locale.minutesAgo(n), locale.hoursAgo(n), locale.daysAgo(n),
          locale.weeksAgo(n), locale.monthsAgo(n), locale.yearsAgo(n), locale.inSeconds(n),
          locale.inMinutes(n), locale.inHours(n), locale.inDays(n), locale.inWeeks(n),
          locale.inMonths(n), locale.inYears(n),
        ]
        expect(new Set(labels).size).toBe(labels.length)
        for (const label of labels) expect(label).toContain(String(n))
      }
    })

    it('preserves each part of an approximate duration', () => {
      const parts = [locale.durationHours(1), locale.durationMinutes(2), locale.durationSeconds(15)]
      expect(locale.durationAbout(parts.join(' '))).toMatch(/1\D+2\D+15/)
    })

    it('keeps the exact clock time in distinct adjacent-day labels', () => {
      const labels = [locale.yesterdayAt('13:47'), locale.todayAt('13:47'), locale.tomorrowAt('13:47')]
      expect(new Set(labels).size).toBe(3)
      for (const label of labels) expect(label).toContain('13:47')
    })
  })
})
