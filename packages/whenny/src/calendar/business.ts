import type { WhennyConfig, DateInput, DayOfWeek } from '../types'
import { getConfig } from '../config'
import { WhennyError, assertValidDate } from '../errors'
import { civilDayNumber, getZonedParts, fromZonedParts, getTimezoneOffset } from '../core/zoned'
import { parseDate } from '../core/utils'

const DAY_MAP: Record<DayOfWeek, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
}

export function getWeekStartNumber(config: WhennyConfig): number {
  const first = DAY_MAP[config.calendar.weekStartsOn]
  if (!Number.isInteger(first)) {
    throw new WhennyError('INVALID_CONFIG', 'weekStartsOn must be a weekday name')
  }
  return first
}

type CivilDate = { year: number; month: number; day: number; weekday: number }

export function calendarZone(input: DateInput, config: WhennyConfig): string {
  if (config.defaultTimezone !== 'local') return config.defaultTimezone
  if (input && typeof input === 'object' && 'zone' in input && typeof input.zone === 'string') {
    return input.zone
  }
  return 'local'
}

function localDate(date: Date): CivilDate {
  return {
    year: date.getFullYear(), month: date.getMonth() + 1,
    day: date.getDate(), weekday: date.getDay(),
  }
}

function dateParts(date: Date, zone: string) {
  return zone === 'local' ? localDate(date) : getZonedParts(date, zone)
}

// A date-line jump can remove a whole working day (e.g. Apia, 2011-12-30).
// Check the endpoints cheaply, then locate the gap only on affected ranges.
function closeSkippedDate(first: number, last: number, zone: string, schedule: ReturnType<typeof workSchedule>) {
  if (zone === 'UTC' || first === last) return false
  const offset = (date: Date) => zone === 'local' ? -date.getTimezoneOffset() : getTimezoneOffset(date, zone)
  let low = (first - 1) * 86_400_000
  let high = (last + 2) * 86_400_000
  const base = offset(new Date(low))
  if (offset(new Date(high)) - base < 20 * 60) return false
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2)
    if (offset(new Date(mid)) - base >= 20 * 60) high = mid
    else low = mid
  }
  const prev = dateParts(new Date(low), zone)
  const missing = civilDayNumber(prev) + 1
  if (missing < first || missing > last || missing >= civilDayNumber(dateParts(new Date(high), zone))) return false
  if (!schedule.weekdays.has((prev.weekday + 1) % 7) || schedule.closed.has(missing)) return false
  schedule.closed.add(missing)
  return true
}

// Only holidays on working days affect a count. Use civil days, not elapsed
// hours, so a 23- or 25-hour day doesn't change the answer.
export function workSchedule({ calendar }: WhennyConfig) {
  const { businessDays, holidays = [] } = calendar
  if (!Array.isArray(businessDays) || !businessDays.length) {
    throw new WhennyError('INVALID_CONFIG', 'businessDays must contain one or more valid weekday names')
  }
  const weekdays = new Set<number>()
  for (const day of businessDays) {
    if (!Number.isInteger(DAY_MAP[day])) {
      throw new WhennyError('INVALID_CONFIG', 'Unknown weekday in businessDays', { input: day })
    }
    weekdays.add(DAY_MAP[day])
  }
  if (!Array.isArray(holidays)) {
    throw new WhennyError('INVALID_CONFIG', 'holidays must be an array of YYYY-MM-DD dates')
  }
  const closed = new Set<number>()
  for (const iso of holidays) {
    const date = typeof iso === 'string' && iso.length === 10 ? new Date(iso) : null
    if (!date || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== iso) {
      throw new WhennyError('INVALID_CONFIG', 'Each holiday must be a valid YYYY-MM-DD date')
    }
    if (weekdays.has(date.getUTCDay())) closed.add(date.getTime() / 86_400_000)
  }
  return { weekdays, closed }
}

export function isBusinessDate(date: CivilDate, config: WhennyConfig): boolean {
  const { weekdays, closed } = workSchedule(config)
  return weekdays.has(date.weekday) && (!closed.size || !closed.has(civilDayNumber(date)))
}

/** Signed number of civil days to shift, excluding the starting date. */
function businessDayDelta(date: CivilDate, days: number, schedule: ReturnType<typeof workSchedule>): number {
  if (!Number.isSafeInteger(days)) {
    throw new WhennyError('INVALID_TIME_UNIT', 'Business-day shifts must be whole, finite numbers')
  }
  const { weekdays, closed } = schedule
  if (!days) return 0

  // Leave at least one day to resolve by weekday. A full workweek after
  // Saturday typically ends on Friday, not the following Saturday.
  const direction = Math.sign(days)
  const weeks = Math.floor((Math.abs(days) - 1) / weekdays.size)
  let delta = direction * weeks * 7
  let weekday = date.weekday
  function advance() {
    do {
      delta += direction
      weekday = (weekday + direction + 7) % 7
    } while (!weekdays.has(weekday))
  }
  const remainder = Math.abs(days) - weeks * weekdays.size
  for (let i = 0; i < remainder; i++) advance()

  if (closed.size) {
    const start = civilDayNumber(date)
    // Process in travel order: extending the result can cross another holiday.
    for (const holiday of [...closed].sort((a, b) => direction * (a - b))) {
      const distance = direction * (holiday - start)
      if (distance > Math.abs(delta)) break
      if (distance > 0) advance()
    }
  }
  return delta
}

/**
 * Check if a date is a business day
 */
export function isBusinessDay(
  date: DateInput,
  config: WhennyConfig = getConfig()
): boolean {
  return isBusinessDate(dateParts(parseDate(date), calendarZone(date, config)), config)
}

/**
 * Count working dates inclusively in either order, ignoring time of day.
 */
export function businessDaysBetween(
  dateA: DateInput,
  dateB: DateInput,
  config: WhennyConfig = getConfig()
): number {
  let a = parseDate(dateA)
  let b = parseDate(dateB)

  // Ensure a is before b
  if (a > b) {
    [a, b] = [b, a]
  }

  const schedule = workSchedule(config)
  const { weekdays, closed } = schedule
  const firstZone = calendarZone(dateA, config)
  const zone = firstZone === 'local' ? calendarZone(dateB, config) : firstZone
  const start = dateParts(a, zone)
  const first = civilDayNumber(start)
  const last = civilDayNumber(dateParts(b, zone))
  closeSkippedDate(first, last, zone, schedule)
  const length = last - first + 1
  let count = Math.floor(length / 7) * weekdays.size
  for (let i = 0; i < length % 7; i++) {
    if (weekdays.has((start.weekday + i) % 7)) count++
  }
  for (const holiday of closed) {
    if (holiday >= first && holiday <= last) count--
  }

  return count
}

/**
 * Get the next business day
 */
export function nextBusinessDay(
  date: DateInput = new Date(),
  config: WhennyConfig = getConfig()
): Date {
  return addBusinessDays(date, 1, config)
}

/**
 * Get the previous business day
 */
export function previousBusinessDay(
  date: DateInput = new Date(),
  config: WhennyConfig = getConfig()
): Date {
  return addBusinessDays(date, -1, config)
}

/**
 * Add business days to a date
 *
 * @example
 * ```typescript
 * addBusinessDays(new Date('2026-02-06'), 5)  // Skip weekends
 * addBusinessDays(new Date('2026-02-06'), -3) // Go backwards
 * ```
 */
export function addBusinessDays(
  date: DateInput,
  days: number,
  config: WhennyConfig = getConfig()
): Date {
  return shiftBusinessDays(parseDate(date), days, config, calendarZone(date, config))
}

export function shiftBusinessDays(date: Date, days: number, config: WhennyConfig, zone: string): Date {
  const parts = dateParts(date, zone)
  const schedule = workSchedule(config)
  let delta = businessDayDelta(parts, days, schedule)
  if (!delta) return new Date(date)
  const start = civilDayNumber(parts)
  const end = start + delta
  if (Math.abs(end) > 100_000_000) throw new WhennyError('INVALID_DATE', 'Business-day shift exceeds the date range')
  if (closeSkippedDate(Math.min(start, end), Math.max(start, end), zone, schedule)) {
    delta = businessDayDelta(parts, days, schedule)
  }
  const result = zone === 'local'
    ? new Date(date)
    : fromZonedParts({ ...parts, day: parts.day + delta }, zone)
  if (zone === 'local') result.setDate(result.getDate() + delta)
  assertValidDate(result, 'addBusinessDays')
  return result
}

/**
 * Subtract business days from a date
 */
export function subtractBusinessDays(
  date: DateInput,
  days: number,
  config: WhennyConfig = getConfig()
): Date {
  return addBusinessDays(date, -days, config)
}
