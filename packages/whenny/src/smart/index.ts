/**
 * Whenny Smart Formatting
 *
 * Context-aware date formatting that automatically chooses the best
 * representation based on how far the date is from now.
 */

import type { WhennyConfig, DateInput, SmartBucket, SmartContext, Timezone } from '../types'
import { defaultConfig, getConfig } from '../config'
import { civilDayNumber, getZonedParts } from '../core/zoned'
import {
  parseDate,
  getLocalTimezone,
  isBrowser,
  SECONDS_IN_MINUTE,
  SECONDS_IN_HOUR,
  SECONDS_IN_WEEK,
  SECONDS_IN_MONTH,
} from '../core/utils'
import { format } from '../core/formatter'
import { isBusinessDate } from '../calendar/business'
import { relative } from '../relative'
import { nextRefresh } from './payload'

export interface SmartOptions {
  /** Timezone to format for (required on server) */
  for?: Timezone
  /** Reference date (instead of now) */
  from?: DateInput
  /** Override config */
  config?: WhennyConfig
}

/**
 * Determine which bucket a date falls into
 */
function findBucket(
  date: Date,
  reference: Date,
  buckets: SmartBucket[],
  timezone: Timezone,
  context: () => SmartContext
): SmartBucket | undefined {
  const diffSeconds = Math.abs(date.getTime() - reference.getTime()) / 1000
  let dayDelta: number | undefined
  let sameYear = false

  for (const bucket of buckets) {
    if (bucket.when && !bucket.when(context())) continue
    if (bucket.older || (bucket.when && bucket.within === undefined)) {
      return bucket
    }

    const { within } = bucket
    if (typeof within === 'number') {
      if (diffSeconds < within) return bucket
      continue
    }

    // Skip calendar conversion for short elapsed-time labels. Civil days
    // may span 23 or 25 hours, so compare local dates rather than durations.
    if (dayDelta === undefined && (within === 'today' || within === 'yesterday' ||
      within === 'tomorrow' || within === 'year')) {
      const target = getZonedParts(date, timezone)
      const origin = getZonedParts(reference, timezone)
      dayDelta = civilDayNumber(target) - civilDayNumber(origin)
      sameYear = target.year === origin.year
    }
    switch (within) {
      case 'minute':
        if (diffSeconds < SECONDS_IN_MINUTE) return bucket
        break

      case 'hour':
        if (diffSeconds < SECONDS_IN_HOUR) return bucket
        break

      case 'today':
        if (dayDelta === 0) return bucket
        break

      case 'yesterday':
        // Older futureBuckets configurations spell tomorrow "yesterday".
        if (dayDelta === (date > reference ? 1 : -1)) return bucket
        break

      case 'tomorrow':
        if (dayDelta === 1) return bucket
        break

      case 'week':
        if (diffSeconds < SECONDS_IN_WEEK) return bucket
        break

      case 'month':
        if (diffSeconds < SECONDS_IN_MONTH) return bucket
        break

      case 'year':
        if (sameYear) return bucket
        break
    }
  }

  // Only an explicit older:true rule may ignore the elapsed-time cutoff.
  return undefined
}

/**
 * Format a date using smart, context-aware formatting
 *
 * Automatically chooses the best representation:
 * - Within a minute: "just now"
 * - Within an hour: "5 minutes ago"
 * - Today: "3:45 PM"
 * - Yesterday: "Yesterday at 3:45 PM"
 * - This week: "Tuesday at 3:45 PM"
 * - This year: "Jan 15"
 * - Older: "Jan 15, 2023"
 *
 * @example
 * ```typescript
 * smart(new Date()) // "just now"
 * smart(fiveMinutesAgo) // "5 minutes ago"
 * smart(yesterday) // "Yesterday at 3:30 PM"
 * ```
 */
export function smart(date: DateInput, options: SmartOptions = {}): string {
  const from = options.from !== undefined ? parseDate(options.from) : new Date()
  return renderSmart(parseDate(date), from, options.config ?? getConfig(), options.for)
}

export interface SmartPayload {
  display: string
  iso: string
  /** Seconds to the next evaluation, rounded up. Null for static labels. */
  refreshIn: number | null
  /** UTC instant for clients that can schedule with millisecond precision. */
  refreshAt: string | null
}

/** A timer-free API response. Custom predicates and renderers are rechecked after one second. */
export function smartPayload(date: DateInput, options: SmartOptions = {}): SmartPayload {
  const target = parseDate(date)
  const from = options.from !== undefined ? parseDate(options.from) : new Date()
  const config = options.config ?? getConfig()
  let at = Infinity
  const display = renderSmart(target, from, config, options.for, (zone, buckets, match) => {
    at = nextRefresh(target, from, config, zone, buckets, match)
  })
  const scheduled = Number.isFinite(at) && at <= 8.64e15
  return {
    display, iso: target.toISOString(),
    refreshIn: scheduled ? Math.ceil((at - from.getTime()) / 1000) : null,
    refreshAt: scheduled ? new Date(at).toISOString() : null,
  }
}

function renderSmart(
  targetDate: Date,
  referenceDate: Date,
  config: WhennyConfig,
  requestedZone?: Timezone,
  onMatch?: (zone: string, buckets: SmartBucket[], match?: SmartBucket) => void,
): string {
  const timezone = requestedZone ?? (config.defaultTimezone === 'local' ? undefined : config.defaultTimezone)

  // Server-side timezone check
  if (!timezone && !isBrowser() && config.server.requireTimezone) {
    if (config.server.warnOnMissingTimezone) {
      // eslint-disable-next-line no-console -- configurable server diagnostic
      console.warn(
        '[whenny] smart() called on server without timezone context. ' +
        'Use smart({ for: timezone }) or configure server.requireTimezone = false'
      )
    }

    // Return fallback format
    switch (config.server.fallbackFormat) {
      case 'iso':
        return targetDate.toISOString()
      case 'utc':
        return format(targetDate, 'MMM DD, YYYY h:mm A [UTC]', config, 'UTC')
      case 'long':
        return format(targetDate, config.formats.presets.long, config)
    }
  }

  // Choose bucket list based on past/future
  const buckets = targetDate > referenceDate
    ? config.smart.futureBuckets ?? defaultConfig.smart.futureBuckets ?? []
    : config.smart.buckets

  const zone = timezone ?? getLocalTimezone()
  // Do not compute calendar data on the common relative-time path.
  let cached: SmartContext | undefined
  function context(): SmartContext {
    if (cached) return cached
    const p = getZonedParts(targetDate, zone)
    cached = {
      secondsUntil: (targetDate.getTime() - referenceDate.getTime()) / 1000,
      daysUntil: civilDayNumber(p) - civilDayNumber(getZonedParts(referenceDate, zone)),
      zone, weekday: p.weekday, hour: p.hour, minute: p.minute,
      isBusinessDay: isBusinessDate(p, config),
      format: template => format(targetDate, template, config, zone),
    }
    return cached
  }
  const bucket = findBucket(targetDate, referenceDate, buckets, zone, context)
  onMatch?.(zone, buckets, bucket)

  if (!bucket) {
    // Fallback to ISO
    return targetDate.toISOString()
  }

  if (typeof bucket.show === 'function') return bucket.show(context())

  // Handle "relative" special value
  if (bucket.show === 'relative') {
    return relative(targetDate, { from: referenceDate, config, for: zone })
  }

  // Format using the bucket's template
  return format(targetDate, bucket.show, config, zone)
}

/**
 * Smart format with explicit timezone (convenience function)
 */
export function smartFor(
  date: DateInput,
  timezone: Timezone,
  options: Omit<SmartOptions, 'for'> = {}
): string {
  return smart(date, { ...options, for: timezone })
}

/**
 * Smart format relative to a specific date (not now)
 */
export function smartFrom(
  date: DateInput,
  reference: DateInput,
  options: Omit<SmartOptions, 'from'> = {}
): string {
  return smart(date, { ...options, from: reference })
}
