/**
 * Whenny Calendar Utilities
 *
 * Calendar helpers for common date operations like checking weekends,
 * finding day boundaries, business day calculations, etc.
 */

import type { WhennyConfig, DateInput, DateUnit } from '../types'
import { getConfig } from '../config'
import { boundary, shift } from '../core/operations'
import { civilDayNumber, getZonedParts } from '../core/zoned'
import { getLocalTimezone, parseDate, isPast as utilIsPast, isFuture as utilIsFuture } from '../core/utils'

import {
  calendarZone,
  getWeekStartNumber,
  isBusinessDay,
  businessDaysBetween,
  nextBusinessDay,
  previousBusinessDay,
  addBusinessDays,
  subtractBusinessDays,
} from './business'

export {
  isBusinessDay,
  businessDaysBetween,
  nextBusinessDay,
  previousBusinessDay,
  addBusinessDays,
  subtractBusinessDays,
} from './business'

// ============================================================================
// QUERIES
// ============================================================================

function zoneFor(date: DateInput, config: WhennyConfig, other?: DateInput): string {
  const zone = calendarZone(date, config)
  if (zone !== 'local') return zone
  const alternate = other === undefined ? 'local' : calendarZone(other, config)
  return alternate === 'local' ? getLocalTimezone() : alternate
}

function daysFromToday(date: DateInput, config: WhennyConfig): number {
  const zone = zoneFor(date, config)
  return civilDayNumber(getZonedParts(parseDate(date), zone)) - civilDayNumber(getZonedParts(new Date(), zone))
}

export function isToday(date: DateInput, config = getConfig()): boolean {
  return daysFromToday(date, config) === 0
}

export function isYesterday(date: DateInput, config = getConfig()): boolean {
  return daysFromToday(date, config) === -1
}

export function isTomorrow(date: DateInput, config = getConfig()): boolean {
  return daysFromToday(date, config) === 1
}

export function isThisWeek(date: DateInput, config = getConfig()): boolean {
  return isSameWeek(date, new Date(), config)
}

export function isThisMonth(date: DateInput, config = getConfig()): boolean {
  return isSameMonth(date, new Date(), config)
}

export function isThisYear(date: DateInput, config = getConfig()): boolean {
  return isSameYear(date, new Date(), config)
}

export function isWeekend(date: DateInput, config = getConfig()): boolean {
  const { weekday } = getZonedParts(parseDate(date), zoneFor(date, config))
  return weekday === 0 || weekday === 6
}

export function isWeekday(date: DateInput, config = getConfig()): boolean {
  return !isWeekend(date, config)
}

/**
 * Check if a date is in the past
 */
export function isPast(date: DateInput): boolean {
  return utilIsPast(parseDate(date))
}

/**
 * Check if a date is in the future
 */
export function isFuture(date: DateInput): boolean {
  return utilIsFuture(parseDate(date))
}

// ============================================================================
// COMPARISONS
// ============================================================================

function pair(a: DateInput, b: DateInput, config: WhennyConfig) {
  const zone = zoneFor(a, config, b)
  return [getZonedParts(parseDate(a), zone), getZonedParts(parseDate(b), zone)]
}

export function isSameDay(dateA: DateInput, dateB: DateInput, config = getConfig()): boolean {
  const [a, b] = pair(dateA, dateB, config)
  return a.year === b.year && a.month === b.month && a.day === b.day
}

export function isSameWeek(dateA: DateInput, dateB: DateInput, config = getConfig()): boolean {
  const [a, b] = pair(dateA, dateB, config)
  const first = getWeekStartNumber(config)
  const start = (date: typeof a) => civilDayNumber(date) - (date.weekday + 7 - first) % 7
  return start(a) === start(b)
}

export function isSameMonth(dateA: DateInput, dateB: DateInput, config = getConfig()): boolean {
  const [a, b] = pair(dateA, dateB, config)
  return a.year === b.year && a.month === b.month
}

export function isSameYear(dateA: DateInput, dateB: DateInput, config = getConfig()): boolean {
  const [a, b] = pair(dateA, dateB, config)
  return a.year === b.year
}

/**
 * Check if dateA is before dateB
 */
export function isBefore(dateA: DateInput, dateB: DateInput): boolean {
  return parseDate(dateA).getTime() < parseDate(dateB).getTime()
}

/**
 * Check if dateA is after dateB
 */
export function isAfter(dateA: DateInput, dateB: DateInput): boolean {
  return parseDate(dateA).getTime() > parseDate(dateB).getTime()
}

/**
 * Check if a date is between two other dates (inclusive)
 */
export function isBetween(
  date: DateInput,
  start: DateInput,
  end: DateInput
): boolean {
  const d = parseDate(date).getTime()
  const s = parseDate(start).getTime()
  const e = parseDate(end).getTime()
  return d >= s && d <= e
}

// ============================================================================
// BOUNDARIES
// ============================================================================

export function startOf(date: DateInput, unit: DateUnit, config = getConfig()): Date {
  return boundary(parseDate(date), unit, zoneFor(date, config), getWeekStartNumber(config), false)
}

export function endOf(date: DateInput, unit: DateUnit, config = getConfig()): Date {
  return boundary(parseDate(date), unit, zoneFor(date, config), getWeekStartNumber(config), true)
}

export function add(date: DateInput, amount: number, unit: DateUnit, config = getConfig()): Date {
  return shift(parseDate(date), amount, unit, zoneFor(date, config))
}

export function subtract(date: DateInput, amount: number, unit: DateUnit, config = getConfig()): Date {
  return add(date, -amount, unit, config)
}

/** Calendar days, not completed 24-hour periods. */
export function daysUntil(date: DateInput, config = getConfig()): number {
  return Math.max(0, daysFromToday(date, config))
}

export function daysSince(date: DateInput, config = getConfig()): number {
  return Math.max(0, -daysFromToday(date, config))
}

// ============================================================================
// EXPORT NAMESPACE
// ============================================================================

export const calendar = {
  // Queries
  isToday,
  isYesterday,
  isTomorrow,
  isThisWeek,
  isThisMonth,
  isThisYear,
  isWeekend,
  isWeekday,
  isBusinessDay,
  isPast,
  isFuture,

  // Comparisons
  isSameDay,
  isSameWeek,
  isSameMonth,
  isSameYear,
  isBefore,
  isAfter,
  isBetween,

  // Boundaries
  startOf,
  endOf,

  // Arithmetic
  add,
  subtract,
  addBusinessDays,
  subtractBusinessDays,

  // Distances
  daysUntil,
  daysSince,
  businessDaysBetween,
  nextBusinessDay,
  previousBusinessDay,
}
