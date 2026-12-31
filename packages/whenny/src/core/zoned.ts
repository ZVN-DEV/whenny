import { WhennyError } from '../errors'

const DAY = 86_400_000
const formatters = new Map<string, Intl.DateTimeFormat>()

type CivilDate = { year: number; month: number; day: number }
export type WallTime = CivilDate & {
  hour: number
  minute: number
  second: number
  millisecond: number
}
type WallInput = CivilDate & Partial<WallTime>

export function clearZoneCache(): void {
  formatters.clear()
}

function formatter(zone: string): Intl.DateTimeFormat {
  const existing = formatters.get(zone)
  if (existing) return existing
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', era: 'short', year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
    if (formatters.size >= 100) formatters.delete(formatters.keys().next().value!)
    formatters.set(zone, fmt)
    return fmt
  } catch {
    throw new WhennyError('INVALID_TIMEZONE', `Invalid time zone: ${zone}`, { input: zone })
  }
}

// Treat the fields as UTC for calendar arithmetic only. setUTCFullYear avoids
// Date.UTC's special conversion of years 0..99 to 1900..1999.
export function civilTime(p: WallInput): number {
  const value = new Date(0)
  value.setUTCFullYear(p.year, p.month - 1, p.day)
  return value.setUTCHours(p.hour ?? 0, p.minute ?? 0, p.second ?? 0, p.millisecond ?? 0)
}

export function civilDayNumber({ year, month, day }: CivilDate): number {
  return civilTime({ year, month, day }) / DAY
}

export function utcParts(date: Date) {
  return {
    year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate(),
    weekday: date.getUTCDay(), hour: date.getUTCHours(), minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(), millisecond: date.getUTCMilliseconds(),
  }
}

export function getZonedParts(date: Date, zone: string) {
  if (zone === 'UTC') return utcParts(date)
  let year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0
  let bc = false
  for (const part of formatter(zone).formatToParts(date)) {
    switch (part.type) {
      case 'year': year = Number(part.value); break
      case 'month': month = Number(part.value); break
      case 'day': day = Number(part.value); break
      case 'hour': hour = Number(part.value); break
      case 'minute': minute = Number(part.value); break
      case 'second': second = Number(part.value); break
      case 'era': bc = part.value === 'BC'; break
    }
  }
  if (bc) year = 1 - year
  const weekday = new Date(civilTime({ year, month, day })).getUTCDay()
  return { year, month, day, weekday, hour, minute, second, millisecond: date.getUTCMilliseconds() }
}

function offsetMs(date: Date, zone: string): number {
  return zone === 'UTC' ? 0 : civilTime(getZonedParts(date, zone)) - date.getTime()
}

export function getTimezoneOffset(date: Date, zone: string): number {
  return offsetMs(date, zone) / 60_000
}

// Sample both sides of a possible transition. During a fold choose the
// earlier matching instant; in a gap advance by its actual size, not an hour.
export function fromZonedParts(parts: WallInput, zone: string): Date {
  const wall = civilTime(parts)
  if (!Number.isFinite(wall)) throw new WhennyError('INVALID_DATE', 'Invalid calendar date')
  if (zone === 'UTC') return new Date(wall)
  const before = offsetMs(new Date(wall - DAY), zone)
  const after = offsetMs(new Date(wall + DAY), zone)
  const candidate = new Date(wall - before)
  if (before === after || offsetMs(candidate, zone) === before) return candidate
  const alternate = new Date(wall - after)
  return offsetMs(alternate, zone) === after ? alternate : candidate
}

export function zonedDayBounds(date: Date, zone: string) {
  const { year, month, day } = getZonedParts(date, zone)
  const start = fromZonedParts({ year, month, day }, zone)
  const next = fromZonedParts({ year, month, day: day + 1 }, zone)
  return { start, end: new Date(next.getTime() - 1) }
}
