import type { DateUnit } from '../types'
import { WhennyError } from '../errors'
import { civilTime, fromZonedParts, getTimezoneOffset, getZonedParts } from './zoned'

const elapsed = new Map([
  ['millisecond', 1], ['second', 1000], ['minute', 60_000], ['hour', 3_600_000],
])

function invalid(unit: string): never {
  throw new WhennyError('INVALID_TIME_UNIT', `Invalid time unit: ${unit}`, { input: unit })
}

export function monthLength(year: number, month: number): number {
  return new Date(civilTime({ year, month: month + 1, day: 0 })).getUTCDate()
}

/** Days and larger units advance the calendar, not a fixed number of milliseconds. */
export function shift(date: Date, count: number, unit: DateUnit, zone: string): Date {
  const key = unit.replace(/s$/, '')
  const ms = elapsed.get(key)
  if (ms) return new Date(date.getTime() + count * ms)
  const amount = Math.trunc(count)
  const p = getZonedParts(date, zone)
  switch (key) {
    case 'day':
    case 'week':
      p.day += amount * (key === 'week' ? 7 : 1)
      break
    case 'year':
    case 'quarter':
    case 'month':
      p.month += amount * (key === 'year' ? 12 : key === 'quarter' ? 3 : 1)
      p.day = Math.min(p.day, monthLength(p.year, p.month))
      break
    default: return invalid(unit)
  }
  // Adding zero must not switch which occurrence of a repeated hour was used.
  return amount === 0 ? new Date(date) : fromZonedParts(p, zone)
}

/** Exclusive upper boundaries are resolved separately in the destination zone. */
export function boundary(
  date: Date, unit: DateUnit, zone: string, weekStart: number, end: boolean
): Date {
  const key = unit.replace(/s$/, '')
  const ms = elapsed.get(key)
  if (ms === 1) return new Date(date)
  const p = getZonedParts(date, zone)
  if (ms) {
    const elapsedToday = ((p.hour * 60 + p.minute) * 60 + p.second) * 1000 + p.millisecond
    let edge = date.getTime() - elapsedToday % ms + (end ? ms - 1 : 0)
    // A clock change can cut an hour in half. Stay on the same side of
    // the transition as the source, including the second copy of a fold.
    const offset = civilTime(p) - date.getTime()
    if (getTimezoneOffset(new Date(edge), zone) !== offset / 60_000) {
      let inside = date.getTime()
      while (Math.abs(edge - inside) > 1) {
        const mid = inside + Math.trunc((edge - inside) / 2)
        if (getTimezoneOffset(new Date(mid), zone) === offset / 60_000) inside = mid
        else edge = mid
      }
      edge = inside
    }
    return new Date(edge)
  }

  const next = end ? 1 : 0
  const { year, month, day } = p
  const start = { year, month, day }
  switch (key) {
    case 'year':
      start.year += next
      start.month = start.day = 1
      break
    case 'quarter':
      start.month = 1 + 3 * (Math.floor((month - 1) / 3) + next)
      start.day = 1
      break
    case 'month':
      start.month += next
      start.day = 1
      break
    case 'week':
      start.day += next * 7 - (p.weekday - weekStart + 7) % 7
      break
    case 'day':
      start.day += next
      break
    default: return invalid(unit)
  }
  const result = fromZonedParts(start, zone)
  return end ? new Date(result.getTime() - 1) : result
}

// Anchor on the larger day-of-month so Jan 31 to Feb 28 is a complete
// month in both directions. Only the residual fraction uses elapsed time.
function monthDifference(a: Date, b: Date, zone: string): number {
  const left = getZonedParts(a, zone)
  const right = getZonedParts(b, zone)
  const reverse = left.day > right.day || (left.day === right.day && a < b)
  const [start, finish] = reverse ? [a, b] : [b, a]
  const sign = reverse ? -1 : 1
  const months = sign * ((left.year - right.year) * 12 + left.month - right.month)
  const anchor = shift(start, months, 'month', zone).getTime()
  const remainder = finish.getTime() - anchor
  if (!remainder) return months * sign
  const neighbor = shift(start, months + Math.sign(remainder), 'month', zone)
  return sign * (months + remainder / Math.abs(neighbor.getTime() - anchor))
}

export function difference(a: Date, b: Date, unit: DateUnit, zone: string): number {
  const key = unit.replace(/s$/, '')
  const ms = elapsed.get(key)
  const delta = a.getTime() - b.getTime()
  if (ms) return delta / ms
  switch (key) {
    case 'day':
    case 'week': {
      const offset = getTimezoneOffset(a, zone) - getTimezoneOffset(b, zone)
      return (delta + offset * 60_000) / (key === 'week' ? 604_800_000 : 86_400_000)
    }
    case 'month': return monthDifference(a, b, zone)
    case 'quarter': return monthDifference(a, b, zone) / 3
    case 'year': return monthDifference(a, b, zone) / 12
    default: return invalid(unit)
  }
}
