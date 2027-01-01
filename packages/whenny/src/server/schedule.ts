import type { DateInput, WhennyConfig } from '../types'
import { getConfig } from '../config'
import { calendarZone, workSchedule } from '../calendar/business'
import { monthLength } from '../core/operations'
import { getLocalTimezone, parseDate, WEEKDAYS_FULL } from '../core/utils'
import { civilDayNumber, fromZonedParts, getZonedParts, utcParts } from '../core/zoned'
import { assertInputLength, assertValidDate, WhennyError } from '../errors'
import { inZone } from '../timezone'

export interface ScheduleOptions {
  /** Captured once. Anchors interval and month-end calculations. */
  from?: DateInput
  timezone?: string
  config?: WhennyConfig
}

/** Immutable, timer-free recurrence. At most 1,000 results per call. */
export interface Schedule {
  /** Local wall time, e.g. 9am, 14:30, or 02:15:30 PM. Default: midnight. */
  at(time: string): Schedule
  /** Reinterpret the schedule in another zone, keeping the same reference instant. */
  inZone(timezone: string): Schedule
  /** Strictly after the reference. Repeated calls do not advance a cursor. */
  next(): Date
  next(count: number): Date[]
  /** Half-open [start, end). Throws rather than truncating at the limit. */
  between(start: DateInput, end: DateInput, limit?: number): Date[]
}

const DAY = 86_400_000
const MAX_COUNT = 1000
const weekdays = WEEKDAYS_FULL.map(name => name.toLowerCase())
const aliases = new Map([['daily', 'day'], ['weekly', 'week'], ['monthly', 'month'], ['yearly', 'year']])
const ordinals = ['first', 'second', 'third', 'fourth', 'fifth']
const suffixes = ['1st', '2nd', '3rd', '4th', '5th']
type Clock = { hour: number; minute: number; second: number }
type Civil = ReturnType<typeof utcParts>
type Workweek = ReturnType<typeof workSchedule>
type Rule =
  | { kind: 'days'; step: number; weekday?: number; filter?: 'weekday' | 'business' }
  | { kind: 'months'; step: number; ordinal?: number; weekday?: number; business?: boolean }

function invalid(message: string): never {
  throw new WhennyError('INVALID_CONFIG', message, { operation: 'every' })
}

function normalize(text: string): string {
  if (typeof text !== 'string') invalid('Schedule rules and times must be strings')
  assertInputLength(text, 'schedule')
  return text.trim().toLowerCase().replace(/\s+/g, ' ')
}

function parseClock(input: string): Clock {
  const match = /^(\d{1,2})(?::(\d{2})(?::(\d{2}))?)?\s*(am|pm)?$/.exec(normalize(input))
  if (!match) invalid('Expected a clock time such as 9am or 17:30')
  const [, h, m, s, period] = match
  const hour = Number(h)
  const minute = Number(m ?? 0)
  const second = Number(s ?? 0)
  if (minute > 59 || second > 59 || (period ? hour < 1 || hour > 12 : hour > 23)) {
    invalid('Invalid schedule time')
  }
  return { hour: period ? hour % 12 + (period === 'pm' ? 12 : 0) : hour, minute, second }
}

function parseRule(input: string): Rule {
  const rule = normalize(input)
  const weekday = weekdays.indexOf(rule)
  if (weekday >= 0) return { kind: 'days', step: 7, weekday }
  if (/^weekdays?$/.test(rule)) return { kind: 'days', step: 1, filter: 'weekday' }
  if (/^business days?$/.test(rule)) return { kind: 'days', step: 1, filter: 'business' }

  const interval = /^(?:(\d+) )?(day|week|month|year)s?$/.exec(rule)
  const unit = interval?.[2] ?? aliases.get(rule)
  if (unit) {
    const n = Number(interval?.[1] ?? 1)
    if (!Number.isSafeInteger(n) || n < 1 || n > 100000) invalid('Expected an interval of 1 to 100000 units')
    if (unit === 'month' || unit === 'year') return { kind: 'months', step: n * (unit === 'year' ? 12 : 1) }
    return { kind: 'days', step: n * (unit === 'week' ? 7 : 1) }
  }

  const [position, name] = rule.replace(/ of (?:the )?month$/, '').split(/ (.+)/)
  const ordinal = position === 'last' ? -1 : Math.max(ordinals.indexOf(position), suffixes.indexOf(position)) + 1
  const target = weekdays.indexOf(name)
  if (ordinal && target >= 0) return { kind: 'months', step: 1, ordinal, weekday: target }
  if (ordinal && (name === 'day' || name === 'business day')) {
    return { kind: 'months', step: 1, ordinal, business: name === 'business day' }
  }
  return invalid('Expected a recurrence such as daily, 2 weeks, second Tuesday or last business day of month')
}

function civil(day: number): Civil {
  const date = new Date(day * DAY)
  assertValidDate(date, 'schedule')
  return utcParts(date)
}

// Epoch day zero was a Thursday. Normalize negative remainders before 1970.
function weekday(day: number): number {
  return ((day + 4) % 7 + 7) % 7
}

function works(week: Workweek, day: number): boolean {
  return week.weekdays.has(weekday(day)) && !week.closed.has(day)
}

// Resolve each month independently. A clamped February must not shift March.
function monthlyDay(
  rule: Extract<Rule, { kind: 'months' }>, month: number, anchor: Civil,
  week: Workweek | undefined, zone: string
): number | undefined {
  const year = Math.floor(month / 12)
  const monthOfYear = month - year * 12 + 1
  const first = civilDayNumber({ year, month: monthOfYear, day: 1 })
  if (!Number.isFinite(first)) throw new WhennyError('INVALID_DATE', 'Schedule exceeds the supported date range')
  const length = monthLength(year, monthOfYear)
  if (!rule.ordinal) return first + Math.min(length, anchor.day) - 1
  const last = first + length - 1
  if (rule.weekday !== undefined) {
    if (rule.ordinal === -1) return last - (weekday(last) - rule.weekday + 7) % 7
    const candidate = first + (rule.weekday - weekday(first) + 7) % 7 + 7 * (rule.ordinal - 1)
    return candidate > last ? undefined : candidate
  }
  if (!week) return rule.ordinal === -1 ? last : first + rule.ordinal - 1

  let remaining = Math.abs(rule.ordinal)
  for (let i = 0; i < length; i++) {
    const n = rule.ordinal === -1 ? last - i : first + i
    if (!works(week, n)) continue
    if (civilDayNumber(getZonedParts(fromZonedParts(civil(n), zone), zone)) !== n) continue
    if (--remaining === 0) return n
  }
  // A month may have no working days.
  return undefined
}

function monthNumber(p: Civil): number {
  return p.year * 12 + p.month - 1
}

function instant(input: DateInput, zone: string): Date {
  return typeof input === 'string' ? inZone(zone, input) : parseDate(input)
}

function schedule(rule: Rule, week: Workweek | undefined, from: Date, zone: string, clock: Clock): Schedule {
  if (!zone || typeof zone !== 'string') throw new WhennyError('INVALID_TIMEZONE', 'Expected a schedule time zone')
  const anchor = getZonedParts(from, zone)

  function collect(start: number, count: number, end?: number): Date[] {
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) invalid('Expected 1 to 1000 occurrences')
    if (end !== undefined && start > end) invalid('Schedule start must not follow end')
    if (start === end) return []
    const results: Date[] = []
    const lowerDate = new Date(start)
    assertValidDate(lowerDate, 'schedule')
    const lower = getZonedParts(lowerDate, zone)
    const index = rule.kind === 'months' ? monthNumber : civilDayNumber
    const first = index(lower)
    const last = end === undefined ? Infinity : index(getZonedParts(new Date(end - 1), zone))
    const origin = rule.kind === 'days' && rule.weekday !== undefined
      ? first + (rule.weekday - lower.weekday + 7) % 7
      : index(anchor)
    // Jump directly to the first eligible interval, even for historical queries.
    let cursor = origin + Math.ceil((first - origin) / rule.step) * rule.step
    for (let i = 0; cursor <= last; i++, cursor += rule.step) {
      if (i >= 10000) invalid('Schedule search exceeded 10000 candidate periods')
      const day = rule.kind === 'months' ? monthlyDay(rule, cursor, anchor, week, zone) : cursor
      if (day === undefined) continue
      const date = civil(day)
      if (rule.kind === 'days') {
        if (rule.filter === 'weekday' && (date.weekday === 0 || date.weekday === 6)) continue
        if (week && !works(week, day)) continue
      }
      const candidate = fromZonedParts({ ...date, ...clock }, zone)
      if (+candidate < start || (end !== undefined && +candidate >= end)) continue
      // Advance through a DST gap, but never turn a missing civil date into
      // an occurrence on a different weekday (e.g. Samoa, December 2011).
      if (civilDayNumber(getZonedParts(candidate, zone)) !== day) continue
      if (results.length === count) invalid('Schedule range exceeds the requested limit')
      results.push(candidate)
      if (end === undefined && results.length === count) break
    }
    return results
  }

  function next(): Date
  function next(count: number): Date[]
  function next(count?: number): Date | Date[] {
    const dates = collect(from.getTime() + 1, count === undefined ? 1 : count)
    return count === undefined ? dates[0] : dates
  }

  return {
    next,
    at: time => schedule(rule, week, from, zone, parseClock(time)),
    inZone: timezone => schedule(rule, week, from, timezone, clock),
    between: (start, end, limit = MAX_COUNT) => collect(+instant(start, zone), limit, +instant(end, zone)),
  }
}

/**
 * A calendar recurrence, not a job runner. Example: every('second Tuesday').at('9am').
 * N-day/week/month/year intervals (1..100000) retain the original calendar anchor.
 * Gaps advance by the DST jump; folds use the first occurrence. Skipped dates
 * and absent ordinals are omitted. Searches stop after 10,000 candidate periods.
 */
export function every(input: string, options: ScheduleOptions = {}): Schedule {
  const rule = parseRule(input)
  const config = options.config ?? getConfig()
  const business = rule.kind === 'days' ? rule.filter === 'business' : rule.business
  const week = business ? workSchedule(config) : undefined
  const from = options.from ?? new Date()
  const selected = options.timezone ?? calendarZone(from, config)
  const zone = selected === 'local' ? getLocalTimezone() : selected
  return schedule(rule, week, instant(from, zone), zone,
    { hour: 0, minute: 0, second: 0 })
}
