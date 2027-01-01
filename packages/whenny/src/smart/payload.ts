import type { SmartBucket, WhennyConfig } from '../types'
import { fromZonedParts, getZonedParts, zonedDayBounds } from '../core/zoned'
import { SECONDS_IN_MINUTE, SECONDS_IN_HOUR, SECONDS_IN_WEEK, SECONDS_IN_MONTH, SECONDS_IN_YEAR } from '../core/utils'

const cutoffs = {
  minute: SECONDS_IN_MINUTE, hour: SECONDS_IN_HOUR,
  week: SECONDS_IN_WEEK, month: SECONDS_IN_MONTH,
}

// Relative labels round down to a whole unit. For future dates the label
// changes just *after* passing an exact multiple, not at the multiple.
function relativeRefresh(target: number, from: Date, config: WhennyConfig, zone: string): number {
  const t = config.relative.thresholds
  const now = from.getTime()
  const seconds = Math.floor(Math.abs(target - now) / 1000)
  const future = target > now
  const bands = [
    [t.justNow, 0], [t.seconds, 1], [t.minutes, SECONDS_IN_MINUTE],
    [t.hours, SECONDS_IN_HOUR], [t.days, 0], [t.weeks, SECONDS_IN_WEEK],
    [t.months, SECONDS_IN_MONTH], [Infinity, SECONDS_IN_YEAR],
  ]
  let lower = 0
  for (const [upper, unit] of bands) {
    if (seconds >= upper) {
      lower = Math.max(lower, Math.ceil(upper))
      continue
    }
    const threshold = future ? target - lower * 1000 + 1 : target + Math.ceil(upper) * 1000
    if (unit === 0) {
      if (upper === t.justNow) return threshold
      return Math.min(threshold, zonedDayBounds(from, zone).end.getTime() + 1)
    }
    const whole = Math.floor(seconds / unit)
    const tick = future ? target - whole * unit * 1000 + 1 : target + (whole + 1) * unit * 1000
    return Math.min(threshold, tick)
  }
  return Infinity
}

/**
 * Only the selected rule and those ahead of it can change the current
 * result. Compute their boundaries directly; never simulate the passage of
 * time or execute caller callbacks speculatively.
 */
export function nextRefresh(
  date: Date, from: Date, config: WhennyConfig, zone: string,
  buckets: SmartBucket[], match?: SmartBucket,
): number {
  const target = date.getTime()
  const now = from.getTime()
  const future = target > now
  let at = Infinity
  function consider(edge: number) {
    if (edge > now && edge < at) at = edge
  }

  if (future) {
    const past = config.smart.buckets[0]
    const unchanged = match?.older && past?.older && !past.when &&
      typeof match.show === 'string' && match.show !== 'relative' && match.show === past.show
    if (!unchanged) consider(target)
  }

  let parts: ReturnType<typeof getZonedParts> | undefined
  for (const bucket of buckets) {
    if (bucket.when || (bucket === match && typeof bucket.show === 'function')) consider(now + 1000)
    const { within } = bucket
    if (!bucket.older && within !== undefined) {
      if (within === 'today' || within === 'yesterday' || within === 'tomorrow' || within === 'year') {
        // Calendar rules are tied to the target's local dates, not every
        // midnight between now and the target. A weekday may persist for days.
        if (future || bucket === match || within === 'yesterday') {
          const { year, month, day } = parts ??= getZonedParts(date, zone)
          if (within === 'year') {
            consider(fromZonedParts({ year: year + (future ? 0 : 1), month: 1, day: 1 }, zone).getTime())
          } else {
            // Older future configs use "yesterday" to mean "tomorrow".
            const offset = future ? (within === 'today' || bucket === match ? 0 : -1)
              : (within === 'yesterday' && bucket === match ? 2 : 1)
            consider(fromZonedParts({ year, month, day: day + offset }, zone).getTime())
          }
        }
      } else {
        const seconds = typeof within === 'number' ? within : cutoffs[within]
        const ms = Math.ceil(seconds * 1000)
        consider(future ? target - ms + 1 : target + ms)
      }
    }
    if (bucket === match) break
  }
  if (match?.show === 'relative') consider(relativeRefresh(target, from, config, zone))
  return at
}
