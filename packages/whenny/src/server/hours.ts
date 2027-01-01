import { workSchedule } from '../calendar/business'
import { timeRange, mergeRanges, type RangeInput, type TimeRange } from './range'
import { civilDayNumber, getTimezoneOffset, getZonedParts } from '../core/zoned'
import { WhennyError, assertValidDate } from '../errors'
import type { DayOfWeek, WhennyConfig } from '../types'

/** A same-day local shift, including open and excluding close. Use 24:00 for midnight. */
export type BusinessShift = { open: string; close: string }
type Shifts = BusinessShift | readonly BusinessShift[]
export type BusinessHours = Shifts | Partial<Record<DayOfWeek, Shifts>>

const HOUR = 3_600_000
const DAY = 24 * HOUR
const MAX_DAYS = 3660
const weekdays: DayOfWeek[] = [
  'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
]
type Interval = { start: number; end: number }

function time(value: string, closing: boolean): number {
  if (closing && value === '24:00') return DAY
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new WhennyError('INVALID_CONFIG', 'Business hours use HH:mm, with 24:00 allowed only at closing')
  }
  return Number(value.slice(0, 2)) * HOUR + Number(value.slice(3)) * 60_000
}

function shifts(input: Shifts): Interval[] {
  const entries: readonly BusinessShift[] = Array.isArray(input) ? input : [input as BusinessShift]
  const intervals = entries.map(shift => ({
    start: time(shift?.open, false),
    end: time(shift?.close, true),
  })).sort((a, b) => a.start - b.start)
  for (const [i, interval] of intervals.entries()) {
    if (interval.start >= interval.end || (i > 0 && intervals[i - 1].end > interval.start)) {
      throw new WhennyError('INVALID_CONFIG', 'Shifts must not overlap or cross midnight; split overnight hours across two days')
    }
  }
  return intervals
}

function schedule(config: WhennyConfig) {
  const { closed, weekdays: working } = workSchedule(config)
  const hours = config.hours === undefined ? { open: '09:00', close: '17:00' } : config.hours
  if (!hours || typeof hours !== 'object') {
    throw new WhennyError('INVALID_CONFIG', 'Expected business hours or a weekday schedule')
  }
  const week = new Map<number, Interval[]>()
  if (Array.isArray(hours) || 'open' in hours || 'close' in hours) {
    const common = shifts(hours as Shifts)
    if (common.length) for (const day of working) week.set(day, common)
  } else {
    for (const [day, entries] of Object.entries(hours)) {
      const index = weekdays.indexOf(day as DayOfWeek)
      if (index < 0) throw new WhennyError('INVALID_CONFIG', 'Unknown weekday in hours', { input: day })
      const intervals = shifts(entries)
      if (working.has(index) && intervals.length) week.set(index, intervals)
    }
  }
  if (!week.size) throw new WhennyError('INVALID_CONFIG', 'At least one business day needs an open shift')
  return { closed, week }
}

// Project local shifts onto each side of the offset change independently.
// A nonexistent 02:15-02:45 shift contributes nothing; a repeated 01:15-01:45
// contributes twice. Whole skipped dates and half-hour changes use the same rule.
function windows(day: number, zone: string, rules: ReturnType<typeof schedule>): Interval[] {
  const entries = rules.week.get(new Date(day * DAY).getUTCDay()) ?? []
  if (!entries.length || rules.closed.has(day)) return []
  const wall = day * DAY
  const result: Interval[] = []
  function project(offset: number, from: number, to: number) {
    for (const shift of entries) {
      const start = Math.max(from, wall + shift.start - offset)
      const end = Math.min(to, wall + shift.end - offset)
      if (start >= end) continue
      const previous = result[result.length - 1]
      if (previous?.end === start) previous.end = end
      else result.push({ start, end })
    }
  }
  const offsetAt = (ms: number) => getTimezoneOffset(new Date(ms), zone) * 60_000
  const from = wall - DAY
  const to = wall + 2 * DAY
  const before = offsetAt(from)
  const after = offsetAt(to)
  if (before === after) {
    project(before, from, to)
  } else {
    let lo = from, hi = to
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2)
      if (offsetAt(mid) === before) lo = mid
      else hi = mid
    }
    project(before, from, hi)
    project(after, hi, to)
  }
  return result
}

function localDay(date: Date, zone: string): number {
  assertValidDate(date, 'business hours')
  return civilDayNumber(getZonedParts(date, zone))
}

function tooFar(): never {
  throw new WhennyError('INVALID_DATE', 'Business hours calculation exceeds the 3,660-day limit')
}

function* intervals(date: Date, zone: string, rules: ReturnType<typeof schedule>, direction: number, until?: Date) {
  const first = localDay(date, zone)
  const last = until && localDay(until, zone)
  if (last !== undefined && last - first >= MAX_DAYS) tooFar()
  for (let i = 0; i < MAX_DAYS; i++) {
    const day = first + direction * i
    if (Math.abs(day) > 99_999_997) tooFar()
    const shifts = windows(day, zone, rules)
    yield* direction > 0 ? shifts : shifts.reverse()
    if (day === last) return
  }
  tooFar()
}

function openAt(date: Date, zone: string, rules: ReturnType<typeof schedule>): boolean {
  const parts = getZonedParts(date, zone)
  if (rules.closed.has(civilDayNumber(parts))) return false
  const time = parts.hour * HOUR + parts.minute * 60_000
  return rules.week.get(parts.weekday)?.some(({ start, end }) => time >= start && time < end) ?? false
}

/** Opening intervals clipped to the requested window, coalesced across midnight. */
export function openWindows(range: RangeInput, zone: string, config: WhennyConfig): TimeRange[] {
  const options = { timezone: zone, weekStartsOn: config.calendar.weekStartsOn }
  const { start, end } = timeRange(range.start, range.end, options)
  const open: RangeInput[] = []
  for (const shift of intervals(start, zone, schedule(config), 1, new Date(+end - 1))) {
    const a = Math.max(+start, shift.start)
    const b = Math.min(+end, shift.end)
    if (a < b) open.push({ start: a, end: b })
  }
  return mergeRanges(open, options)
}

export function isOpen(date: Date, zone: string, config: WhennyConfig): boolean {
  assertValidDate(date, 'isOpen')
  return openAt(date, zone, schedule(config))
}

function nextBoundary(date: Date, zone: string, config: WhennyConfig, key: keyof Interval): Date {
  const rules = schedule(config)
  for (const shift of intervals(date, zone, rules, 1)) {
    const edge = shift[key]
    if (edge <= date.getTime()) continue
    // A shift can continue across midnight. Only return real status changes.
    if (!openAt(new Date(key === 'start' ? edge - 1 : edge), zone, rules)) return new Date(edge)
  }
  return tooFar()
}

export function nextOpening(date: Date, zone: string, config: WhennyConfig): Date {
  return nextBoundary(date, zone, config, 'start')
}

export function nextClosing(date: Date, zone: string, config: WhennyConfig): Date {
  return nextBoundary(date, zone, config, 'end')
}

/** Elapsed open time, rounded to the nearest millisecond. Exact deadlines may equal closing. */
export function addBusinessHours(date: Date, hours: number, zone: string, config: WhennyConfig): Date {
  assertValidDate(date, 'addBusinessHours')
  if (!Number.isFinite(hours)) throw new WhennyError('INVALID_TIME_UNIT', 'Business hours must be finite')
  if (Math.abs(hours) > MAX_DAYS * 24) tooFar()
  let remaining = Math.round(Math.abs(hours) * HOUR)
  if (!remaining) return new Date(date)
  const direction = Math.sign(hours)
  const time = date.getTime()
  for (const { start, end } of intervals(date, zone, schedule(config), direction)) {
    const cursor = direction > 0 ? Math.max(time, start) : Math.min(time, end)
    const available = direction > 0 ? end - cursor : cursor - start
    if (available <= 0) continue
    if (remaining <= available) return new Date(cursor + direction * remaining)
    remaining -= available
  }
  return tooFar()
}

/** Signed elapsed open hours, positive when the second instant is later. */
export function businessHoursBetween(date: Date, other: Date, zone: string, config: WhennyConfig): number {
  const [first, last] = date <= other ? [date, other] : [other, date]
  let total = 0
  for (const { start, end } of intervals(first, zone, schedule(config), 1, last)) {
    total += Math.max(0, Math.min(+last, end) - Math.max(+first, start))
  }
  return (date > other && total ? -total : total) / HOUR
}
