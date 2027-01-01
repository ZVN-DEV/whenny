/**
 * Whenny Formatter
 *
 * Handles all date formatting with intuitive pattern tokens.
 *
 * Pattern Reference:
 * | Pattern | Example   | Description              |
 * |---------|-----------|--------------------------|
 * | Q, Qo   | 1, 1st    | Quarter                  |
 * | X, x    |           | Unix seconds, milliseconds |
 * | YYYY    | 2026      | 4-digit year             |
 * | YY      | 26        | 2-digit year             |
 * | MMMM    | February  | Full month name          |
 * | MMM     | Feb       | Short month name         |
 * | MM      | 02        | Zero-padded month        |
 * | M       | 2         | Month number             |
 * | dddd    | Tuesday   | Full weekday             |
 * | ddd     | Tue       | Short weekday            |
 * | DD      | 03        | Zero-padded day          |
 * | D       | 3         | Day number               |
 * | Do      | 3rd       | Ordinal day              |
 * | HH      | 15        | 24-hour, zero-padded     |
 * | H       | 15        | 24-hour                  |
 * | hh      | 03        | 12-hour, zero-padded     |
 * | h       | 3         | 12-hour                  |
 * | mm      | 05        | Minutes, zero-padded     |
 * | m       | 5         | Minutes                  |
 * | ss      | 09        | Seconds, zero-padded     |
 * | s       | 9         | Seconds                  |
 * | SSS     | 123       | Milliseconds             |
 * | A       | PM        | AM/PM uppercase          |
 * | a       | pm        | am/pm lowercase          |
 * | Z       | EST       | Timezone abbreviation    |
 * | ZZ      | -05:00    | Timezone offset          |
 *
 * Escape text with square brackets: [at] -> "at"
 */

import type { WhennyConfig, Timezone } from '../types'
import { getConfig } from '../config'
import { getLocale } from '../i18n'
import { WhennyError } from '../errors'
import { clearZoneCache, getZonedParts } from './zoned'
import {
  clearLocalZoneCache,
  getLocalTimezone,
  padZero,
  formatOrdinal,
  getTimezoneAbbreviation,
  formatTimezoneOffset,
  getTimezoneOffset,
} from './utils'

type DateParts = ReturnType<typeof getZonedParts>

export function clearFormatterCache(): void {
  clearZoneCache()
  clearLocalZoneCache()
  templates.clear()
}

/**
 * Pattern handlers map
 */
type PatternHandler = (parts: DateParts, date: Date, config: WhennyConfig, timezone?: Timezone) => string

const patternHandlers: Record<string, PatternHandler> = {
  // Year
  YYYY: (parts) => padZero(parts.year, 4),
  Q: (parts) => String(Math.ceil(parts.month / 3)),
  Qo: (parts) => formatOrdinal(Math.ceil(parts.month / 3)),
  X: (_, date) => String(Math.floor(date.getTime() / 1000)),
  x: (_, date) => String(date.getTime()),
  YY: (parts) => padZero(parts.year, 2).slice(-2),

  // Month
  MMMM: (parts, _date, config) => getLocale(config.locale).monthsFull[parts.month - 1],
  MMM: (parts, _date, config) => getLocale(config.locale).monthsShort[parts.month - 1],
  MM: (parts) => padZero(parts.month),
  M: (parts) => parts.month.toString(),

  // Weekday
  dddd: (parts, _date, config) => getLocale(config.locale).weekdaysFull[parts.weekday],
  ddd: (parts, _date, config) => getLocale(config.locale).weekdaysShort[parts.weekday],

  // Day
  Do: (parts, _date, config) => config.locale.startsWith('en') ? formatOrdinal(parts.day) : String(parts.day),
  DD: (parts) => padZero(parts.day),
  D: (parts) => parts.day.toString(),

  // Hour 24h
  HH: (parts) => padZero(parts.hour),
  H: (parts) => parts.hour.toString(),

  // Hour 12h
  hh: (parts) => padZero(parts.hour % 12 || 12),
  h: (parts) => (parts.hour % 12 || 12).toString(),

  // Minutes
  mm: (parts) => padZero(parts.minute),
  m: (parts) => parts.minute.toString(),

  // Seconds
  ss: (parts) => padZero(parts.second),
  s: (parts) => parts.second.toString(),

  // Milliseconds
  SSS: (parts) => padZero(parts.millisecond, 3),

  // AM/PM
  A: (parts) => (parts.hour < 12 ? 'AM' : 'PM'),
  a: (parts) => (parts.hour < 12 ? 'am' : 'pm'),

  // Timezone
  ZZ: (_parts, date, _config, timezone) => {
    const tz = timezone ?? getLocalTimezone()
    return formatTimezoneOffset(getTimezoneOffset(date, tz))
  },
  Z: (_parts, date, _config, timezone) => {
    const tz = timezone ?? getLocalTimezone()
    return getTimezoneAbbreviation(date, tz)
  },
}

// Tokenize once per pattern, never once per date. Templates store only
// instructions, so the same pattern can serve different zones and configs.
type Instruction = string | PatternHandler
const templates = new Map<string, Instruction[]>()
const tokens = /\[([^\]]*)\]|\{(\w+)\}|YYYY|MMMM|dddd|SSS|MMM|ddd|YY|MM|DD|Do|HH|hh|mm|ss|ZZ|Qo|[QXxMDHhmsAaZ]/g

function compile(template: string): Instruction[] {
  const cached = templates.get(template)
  if (cached) return cached
  const steps: Instruction[] = []
  let index = 0
  for (const match of template.matchAll(tokens)) {
    const [token, literal, legacy] = match
    if (match.index! > index) steps.push(template.slice(index, match.index))
    if (literal !== undefined) steps.push(literal)
    else if (legacy) {
      steps.push(Object.prototype.hasOwnProperty.call(legacyTokenHandlers, legacy)
        ? legacyTokenHandlers[legacy] : token)
    } else {
      steps.push(patternHandlers[token])
    }
    index = match.index! + token.length
  }
  if (index < template.length) steps.push(template.slice(index))
  if (template.length <= 256) {
    if (templates.size >= 128) templates.delete(templates.keys().next().value!)
    templates.set(template, steps)
  }
  return steps
}

/**
 * Format a date using intuitive pattern tokens
 *
 * @example
 * ```typescript
 * format(date, 'dddd, MMMM D')      // "Tuesday, February 3"
 * format(date, 'MMMM Do, YYYY')     // "February 3rd, 2026"
 * format(date, 'MM/DD/YYYY')        // "02/03/2026"
 * format(date, 'h:mm A')            // "3:30 PM"
 * format(date, 'HH:mm:ss')          // "15:30:45"
 * format(date, 'MMM D [at] h:mm A') // "Feb 3 at 3:30 PM"
 * ```
 */
export function format(
  date: Date,
  template: string,
  config: WhennyConfig = getConfig(),
  timezone?: Timezone
): string {
  const zone = timezone ?? (config.defaultTimezone === 'local' ? getLocalTimezone() : config.defaultTimezone)
  return renderFormat(date, template, config, zone, getZonedParts(date, zone))
}

// An immutable Whenny instance already knows its calendar fields.
export function renderFormat(
  date: Date, template: string, config: WhennyConfig, zone: Timezone, parts: DateParts
): string {
  let result = ''
  for (const step of compile(template)) {
    result += typeof step === 'string' ? step : step(parts, date, config, zone)
  }
  return result
}

/**
 * Legacy token handlers for backward compatibility with {token} syntax
 */
const legacyTokenHandlers: Record<string, PatternHandler> = {
  year: (parts) => parts.year.toString(),
  yearShort: (parts) => parts.year.toString().slice(-2),
  month: (parts) => padZero(parts.month),
  monthShort: (parts, _date, config) => getLocale(config.locale).monthsShort[parts.month - 1],
  monthFull: (parts, _date, config) => getLocale(config.locale).monthsFull[parts.month - 1],
  day: (parts) => padZero(parts.day),
  dayOrdinal: (parts, _date, config) => config.locale.startsWith('en') ? formatOrdinal(parts.day) : String(parts.day),
  weekday: (parts, _date, config) => getLocale(config.locale).weekdaysFull[parts.weekday],
  weekdayShort: (parts, _date, config) => getLocale(config.locale).weekdaysShort[parts.weekday],
  hour: (parts, _date, config) => {
    if (config.formats.hour12) {
      return (parts.hour % 12 || 12).toString()
    }
    return padZero(parts.hour)
  },
  hour24: (parts) => padZero(parts.hour),
  hour12: (parts) => (parts.hour % 12 || 12).toString(),
  minute: (parts) => padZero(parts.minute),
  second: (parts) => padZero(parts.second),
  millisecond: (parts) => padZero(parts.millisecond, 3),
  ampm: (parts) => (parts.hour < 12 ? 'am' : 'pm'),
  AMPM: (parts) => (parts.hour < 12 ? 'AM' : 'PM'),
  timezone: (_parts, date, _config, timezone) => {
    const tz = timezone ?? getLocalTimezone()
    return getTimezoneAbbreviation(date, tz)
  },
  offset: (_parts, date, _config, timezone) => {
    const tz = timezone ?? getLocalTimezone()
    return formatTimezoneOffset(getTimezoneOffset(date, tz))
  },
  offsetShort: (_parts, date, _config, timezone) => {
    const tz = timezone ?? getLocalTimezone()
    const offset = getTimezoneOffset(date, tz)
    const hours = Math.floor(Math.abs(offset) / 60)
    return offset >= 0 ? `+${hours}` : `-${hours}`
  },
  time: (parts, _date, config) => {
    const minute = padZero(parts.minute)
    if (config.formats.hour12) {
      const hour12 = parts.hour % 12 || 12
      const ampm = parts.hour < 12 ? 'AM' : 'PM'
      return `${hour12}:${minute} ${ampm}`
    }
    return `${padZero(parts.hour)}:${minute}`
  },
}

/**
 * Format using a preset name
 */
export function formatPreset(
  date: Date,
  presetName: string,
  config: WhennyConfig = getConfig(),
  timezone?: Timezone
): string {
  const template = config.formats.presets[presetName]
  if (!template) {
    throw new WhennyError('INVALID_CONFIG', `Unknown format preset: ${presetName}`)
  }
  return format(date, template, config, timezone)
}

/**
 * Format as ISO 8601
 */
export function formatISO(date: Date): string {
  return date.toISOString()
}

/**
 * Format as short date: "Jan 15"
 */
export function formatShort(
  date: Date,
  config: WhennyConfig = getConfig(),
  timezone?: Timezone
): string {
  return formatPreset(date, 'short', config, timezone)
}

/**
 * Format as long date: "January 15, 2024"
 */
export function formatLong(
  date: Date,
  config: WhennyConfig = getConfig(),
  timezone?: Timezone
): string {
  return formatPreset(date, 'long', config, timezone)
}

/**
 * Format as time only: "3:30 PM"
 */
export function formatTime(
  date: Date,
  config: WhennyConfig = getConfig(),
  timezone?: Timezone
): string {
  return formatPreset(date, 'time', config, timezone)
}

/**
 * Format as date and time: "Jan 15, 3:30 PM"
 */
export function formatDateTime(
  date: Date,
  config: WhennyConfig = getConfig(),
  timezone?: Timezone
): string {
  return formatPreset(date, 'datetime', config, timezone)
}

/**
 * Convert a date to a specific timezone for display
 */
export function formatInTimezone(
  date: Date,
  timezone: Timezone,
  template: string,
  config: WhennyConfig = getConfig()
): string {
  return format(date, template, config, timezone)
}
