/**
 * Whenny Natural Language Parsing
 *
 * Parse human-friendly date expressions like "next tuesday at 3pm"
 * or "in 2 weeks".
 *
 * Features:
 * - Relative time: "in 5 minutes", "2 hours ago"
 * - Named days: "next tuesday", "last friday"
 * - Semantic: "end of month", "start of year"
 * - Time expressions: "tomorrow at 3pm", "friday morning"
 * - Safe recursion with depth limits
 */

import type { WhennyConfig, Timezone, TimeUnit } from '../types'
import { getConfig } from '../config'
import { getLocalTimezone } from '../core/utils'
import { shift, boundary } from '../core/operations'
import { getZonedParts, fromZonedParts } from '../core/zoned'
import { getWeekStartNumber, shiftBusinessDays } from '../calendar/business'
import {
  assertValidDate,
  WhennyError,
  MAX_INPUT_LENGTH,
  MAX_PARSE_DEPTH,
} from '../errors'

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface ParseOptions {
  /** Calendar time zone (defaults to the configured zone or local time) */
  timezone?: Timezone
  /** Reference date (default: now) */
  from?: Date
  /** Config override */
  config?: WhennyConfig
}

export interface ParseResult {
  /** The parsed date */
  date: Date
  /** Whether the interpretation is unambiguous */
  confident: boolean
  /** The input that was matched */
  matched: string
}

/** Internal options with depth tracking */
interface InternalParseOptions extends ParseOptions {
  /** Current recursion depth (internal use only) */
  _depth?: number
}

// ─────────────────────────────────────────────────────────────────────────────
// Valid time units for type-safe matching
// ─────────────────────────────────────────────────────────────────────────────

const VALID_TIME_UNITS: ReadonlySet<string> = new Set([
  'second', 'minute', 'hour', 'day', 'week', 'month', 'year',
])

const WEEKDAYS: readonly string[] = [
  'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
]

const TIME_OF_DAY_HOURS: Record<string, number> = {
  morning: 9,
  afternoon: 14,
  evening: 18,
  night: 21,
}

// ─────────────────────────────────────────────────────────────────────────────
// Main API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse a natural language date expression.
 *
 * @example
 * ```typescript
 * parse('tomorrow')           // Tomorrow at midnight
 * parse('next tuesday')       // Coming Tuesday
 * parse('in 2 weeks')         // 2 weeks from now
 * parse('tomorrow at 3pm')    // Tomorrow at 3:00 PM
 * parse('end of month')       // Last day of current month
 * ```
 *
 * @returns The parsed Date, or null if the input couldn't be parsed.
 */
export function parse(
  input: string,
  options: ParseOptions = {}
): Date | null {
  const result = parseWithInfo(input, options)
  return result?.date ?? null
}

/**
 * Parse with additional information about the match.
 *
 * @example
 * ```typescript
 * const result = parseWithInfo('next friday')
 * // { date: Date, confident: true, matched: 'next friday' }
 * ```
 */
export function parseWithInfo(
  input: string,
  options: ParseOptions = {}
): ParseResult | null {
  // Validate input
  if (typeof input !== 'string') {
    return null
  }

  const trimmed = input.trim()
  if (trimmed === '') {
    return null
  }

  // Check input length for security
  if (trimmed.length > MAX_INPUT_LENGTH) {
    throw new WhennyError(
      'INPUT_TOO_LONG',
      `Input exceeds maximum length of ${MAX_INPUT_LENGTH} characters`,
      {
        input: `${trimmed.slice(0, 50)}...`,
        received: `${trimmed.length} characters`,
        operation: 'natural.parse',
      }
    )
  }

  // Check recursion depth
  const internalOpts = options as InternalParseOptions
  const depth = internalOpts._depth ?? 0
  if (depth > MAX_PARSE_DEPTH) {
    throw new WhennyError(
      'PARSE_DEPTH_EXCEEDED',
      'Maximum parsing depth exceeded - input may be too complex',
      {
        input: trimmed.slice(0, 100),
        depth,
        maxDepth: MAX_PARSE_DEPTH,
        operation: 'natural.parse',
      }
    )
  }

  const config = options.config ?? getConfig()
  const reference = options.from ?? new Date()
  assertValidDate(reference, 'natural.parse')
  const timezone = options.timezone ?? config.defaultTimezone
  const zone = timezone === 'local' ? getLocalTimezone() : timezone
  const normalized = trimmed.toLowerCase()

  // Try each parser in order of specificity
  const parsers: Parser[] = [
    parseRelativeTime,
    parseRelativeDate,
    parseNamedDay,
    parseSemanticDate,
    parseTimeExpression,
  ]

  for (const parser of parsers) {
    const result = parser(normalized, reference, config, zone, depth)
    if (result) {
      assertValidDate(result.date, 'natural.parse')
      return result
    }
  }

  return null
}

// ─────────────────────────────────────────────────────────────────────────────
// Parser Types
// ─────────────────────────────────────────────────────────────────────────────

type Parser = (
  input: string,
  reference: Date,
  config: WhennyConfig,
  zone: Timezone,
  depth: number
) => ParseResult | null

// ─────────────────────────────────────────────────────────────────────────────
// Parsers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse relative time expressions: "in 5 minutes", "2 hours ago"
 */
function parseRelativeTime(
  input: string, reference: Date, config: WhennyConfig, zone: Timezone
): ParseResult | null {
  const future = input.match(/^in\s+(\d+)\s+(business day|\w+?)s?$/)
  const past = input.match(/^(\d+)\s+(business day|\w+?)s?\s+ago$/)
  const match = future ?? past
  if (match) {
    const count = Number(match[1]) * (future ? 1 : -1)
    const unit = match[2]
    if (unit === 'business day') {
      return { date: shiftBusinessDays(reference, count, config, zone), confident: true, matched: input }
    }
    if (!isValidTimeUnit(unit)) return null
    return { date: shift(reference, count, unit, zone), confident: true, matched: input }
  }

  const few = input.match(/^a\s+few\s+(second|minute|hour)s?\s+ago$/)
  if (few && isValidTimeUnit(few[1])) {
    return { date: shift(reference, -3, few[1], zone), confident: false, matched: input }
  }
  return null
}

function parseRelativeDate(
  input: string, reference: Date, config: WhennyConfig, zone: Timezone
): ParseResult | null {
  let date: Date
  if (input === 'now') {
    date = new Date(reference)
  } else if (input === 'today' || input === 'tomorrow' || input === 'yesterday') {
    const offset = input === 'today' ? 0 : input === 'tomorrow' ? 1 : -1
    const { year, month, day } = getZonedParts(reference, zone)
    date = fromZonedParts({ year, month, day: day + offset }, zone)
  } else if (input === 'next business day' || input === 'last business day') {
    const workday = shiftBusinessDays(reference, input === 'next business day' ? 1 : -1, config, zone)
    date = boundary(workday, 'day', zone, 0, false)
  } else {
    const match = input.match(/^(next|last) (week|month|year)$/)
    if (!match || !isValidTimeUnit(match[2])) return null
    const value = shift(reference, match[1] === 'next' ? 1 : -1, match[2], zone)
    date = boundary(value, match[2], zone, getWeekStartNumber(config), false)
  }
  return { date, confident: true, matched: input }
}

/** "this" means within the configured week; "next" and "last" are strict. */
function parseNamedDay(
  input: string, reference: Date, config: WhennyConfig, zone: Timezone
): ParseResult | null {
  const match = input.match(/^(?:(next|last|this)\s+)?(\w+)$/)
  if (!match) return null
  const target = WEEKDAYS.indexOf(match[2])
  if (target < 0) return null
  const { year, month, day, weekday } = getZonedParts(reference, zone)
  let delta = target - weekday
  if (match[1] === 'this') {
    const first = getWeekStartNumber(config)
    delta = (target - first + 7) % 7 - (weekday - first + 7) % 7
  } else if (match[1] === 'last') {
    if (delta >= 0) delta -= 7
  } else if (delta <= 0) {
    delta += 7
  }
  const date = fromZonedParts({ year, month, day: day + delta }, zone)
  return { date, confident: Boolean(match[1]), matched: input }
}

function atTime(date: Date, zone: string, hour: number, minute = 0): Date {
  const { year, month, day } = getZonedParts(date, zone)
  return fromZonedParts({ year, month, day, hour, minute }, zone)
}

function parseSemanticDate(
  input: string, reference: Date, config: WhennyConfig, zone: Timezone
): ParseResult | null {
  if (input === 'tonight' || input === 'end of day') {
    const date = atTime(reference, zone, getTimeOfDayHour('night', config))
    return { date, confident: true, matched: input }
  }

  const match = input.match(/^(start|beginning|end) of (week|month|next month|year)$/)
  if (!match) return null
  const next = match[2] === 'next month'
  const unit = next ? 'month' : match[2]
  if (!isValidTimeUnit(unit)) return null
  const base = next ? shift(reference, 1, 'month', zone) : reference
  const end = match[1] === 'end'
  let date = boundary(base, unit, zone, getWeekStartNumber(config), end)
  // "End of week" means the final weekday at midnight, not its last millisecond.
  if (end && unit === 'week') date = boundary(date, 'day', zone, 0, false)
  return { date, confident: true, matched: input }
}

/**
 * Parse time expressions: "tomorrow at 3pm", "next friday at 10:30"
 */
function parseTimeExpression(
  input: string,
  reference: Date,
  config: WhennyConfig,
  zone: Timezone,
  depth: number
): ParseResult | null {
  // Match "X at Y" patterns (with recursion depth tracking)
  const atMatch = input.match(
    /^(.+?)\s+at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i
  )
  if (atMatch) {
    // Recursively parse the date part with depth tracking
    const datePartResult = parseWithInfo(atMatch[1], {
      from: reference,
      timezone: zone,
      config,
      _depth: depth + 1,
    } as InternalParseOptions)

    if (!datePartResult) return null

    let hours = parseInt(atMatch[2], 10)
    const minutes = atMatch[3] ? parseInt(atMatch[3], 10) : 0
    const ampm = atMatch[4]?.toLowerCase()

    // Validate hours and minutes
    if (hours > 23 || minutes > 59 || (ampm && (hours < 1 || hours > 12))) {
      return null
    }

    // Handle 12-hour format
    if (ampm === 'pm' && hours !== 12) hours += 12
    if (ampm === 'am' && hours === 12) hours = 0

    // Bare "at 5" can mean a meeting after lunch. "05:30" is explicitly 24-hour.
    if (!ampm && atMatch[2].length === 1 && hours >= 1 && hours <= 7) {
      hours += 12
    }

    const date = atTime(datePartResult.date, zone, hours, minutes)

    return { date, confident: true, matched: input }
  }

  // "tomorrow morning", "tomorrow afternoon", etc.
  const timeOfDayMatch = input.match(
    /^(.+?)\s+(morning|afternoon|evening|night)$/i
  )
  if (timeOfDayMatch) {
    const datePartResult = parseWithInfo(timeOfDayMatch[1], {
      from: reference,
      timezone: zone,
      config,
      _depth: depth + 1,
    } as InternalParseOptions)

    if (!datePartResult) return null

    const timeOfDay = timeOfDayMatch[2].toLowerCase()
    const hour = getTimeOfDayHour(timeOfDay, config)

    const date = atTime(datePartResult.date, zone, hour)

    return { date, confident: true, matched: input }
  }

  return null
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Type guard for valid time units.
 */
function isValidTimeUnit(unit: string): unit is TimeUnit {
  return VALID_TIME_UNITS.has(unit)
}

/**
 * Safely get hour for time of day with fallback.
 */
function getTimeOfDayHour(timeOfDay: string, config: WhennyConfig): number {
  // Check config first
  const configNatural = config.natural as unknown as Record<string, unknown> | undefined
  if (configNatural && typeof configNatural[timeOfDay] === 'number') {
    return configNatural[timeOfDay] as number
  }

  // Fallback to defaults
  return TIME_OF_DAY_HOURS[timeOfDay] ?? 12
}

// ─────────────────────────────────────────────────────────────────────────────
// Utility Functions
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Check if a string can be parsed as a natural language date.
 *
 * @example
 * ```typescript
 * canParse('tomorrow')      // true
 * canParse('asdfghjkl')     // false
 * ```
 */
export function canParse(input: string): boolean {
  try {
    return parse(input) !== null
  } catch {
    return false
  }
}

/**
 * Get all possible interpretations of an ambiguous expression.
 *
 * @example
 * ```typescript
 * suggest('friday')  // [Date] - returns next Friday
 * ```
 */
export function suggest(input: string, options: ParseOptions = {}): Date[] {
  try {
    const result = parse(input, options)
    if (!result) return []
    // Could be extended to return multiple possibilities for ambiguous inputs
    return [result]
  } catch {
    return []
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Namespace Export
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Natural language parsing namespace.
 *
 * @example
 * ```typescript
 * import { natural } from 'whenny/natural'
 *
 * natural.parse('tomorrow')
 * natural.canParse('next friday')
 * ```
 */
export const natural = {
  parse,
  parseWithInfo,
  canParse,
  suggest,
}
