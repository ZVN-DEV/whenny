import { createConfig } from '../config'
import { createWhenny } from '../core/whenny'
import { getLocalTimezone, parseDate } from '../core/utils'
import { getZonedParts } from '../core/zoned'
import { WhennyError } from '../errors'
import { parse } from '../natural'
import { fromTransfer } from '../transfer'
import { inZone } from '../timezone'
import type { DateInput, DateUnit, TransferPayload, Whenny, WhennyUserConfig } from '../types'
import { openWindows } from './hours'
import { timeRange, type RangeInput, type SlotOptions, type TimeRange } from './range'
import { every, type Schedule } from './schedule'
import type { SmartPayload } from '../smart'

export type ScopeOptions = WhennyUserConfig & {
  timezone?: string
  /** Local YYYY-MM-DD closures. Shorthand for calendar.holidays. */
  holidays?: readonly string[]
}
export type ContextOptions = ScopeOptions & { timezone: string; now?: DateInput }

export interface SmartFeed {
  asOf: string
  items: SmartPayload[]
  refreshAt: string | null
  /** Whole seconds to the earliest label refresh, rounded down. Not a caching policy. */
  maxAge: number | null
}

export interface WhennyScope {
  (input: DateInput): Whenny
  now(): Whenny
  today(): Whenny
  yesterday(): Whenny
  tomorrow(): Whenny
  inZone(timezone: string, dateString?: string): Whenny
  utc(dateString?: string): Whenny
  fromTransfer(payload: TransferPayload): Whenny
  parse(phrase: string): Whenny | null
  every(rule: string, options?: { from?: DateInput; timezone?: string }): Schedule
  /** Query the period containing this scope's current instant. */
  range(unit?: DateUnit): TimeRange
  smartFeed(dates: readonly DateInput[]): SmartFeed
  openWindows(range: RangeInput): TimeRange[]
  slots(range: RangeInput, minutes: number, options?: SlotOptions): TimeRange[]
}

function scope(options: ScopeOptions, reference?: number): WhennyScope {
  const { timezone, holidays, ...settings } = options
  if (holidays !== undefined) {
    if (settings.calendar?.holidays !== undefined) {
      throw new WhennyError('INVALID_CONFIG', 'Specify holidays or calendar.holidays, not both')
    }
    settings.calendar = { ...settings.calendar, holidays }
  }
  if (timezone !== undefined && settings.defaultTimezone !== undefined && settings.defaultTimezone !== timezone) {
    throw new WhennyError('INVALID_CONFIG', 'Specify only one default time zone')
  }
  const config = createConfig({ ...settings, defaultTimezone: timezone ?? settings.defaultTimezone })
  const explicit = config.defaultTimezone !== 'local'
  const zone = explicit ? config.defaultTimezone : getLocalTimezone()
  const clock = () => reference ?? Date.now()
  if (explicit) getZonedParts(new Date(clock()), zone)

  const instant = (value: DateInput) => reference !== undefined && typeof value === 'string'
    ? inZone(zone, value) : value
  const make = (input: DateInput) => createWhenny(instant(input), { config, reference, timezone: zone, explicitZone: explicit })
  const now = () => make(clock())
  const today = () => now().startOf('day')
  function zoned(timezone: string, value?: string) {
    const input = value === undefined ? clock() : inZone(timezone, value)
    return createWhenny(input, { config, reference, timezone })
  }
  const endpoints = (r: RangeInput) => ({ start: instant(r.start), end: instant(r.end) })
  const windows = (range: RangeInput) => openWindows(endpoints(range), zone, config)
  return Object.assign<typeof make, Pick<WhennyScope, keyof WhennyScope>>(make, {
    now, today,
    yesterday: () => today().subtract(1, 'millisecond').startOf('day'),
    tomorrow: () => make(today().range().end),
    inZone: zoned,
    utc: value => zoned('UTC', value),
    fromTransfer(payload) {
      const { date, originZone } = fromTransfer(payload)
      return createWhenny(date, { config, reference, originZone, timezone: explicit ? zone : originZone })
    },
    parse(phrase) {
      const date = parse(phrase, { from: new Date(clock()), timezone: zone, config })
      return date && make(date)
    },
    every: (rule, opts) => every(rule, { from: opts?.from ?? clock(), timezone: opts?.timezone ?? zone, config }),
    range: unit => now().range(unit),
    smartFeed(dates) {
      const from = clock()
      let first = Infinity
      const items = dates.map(input => {
        const item = make(input).smartPayload({ from })
        if (item.refreshAt !== null) first = Math.min(first, Date.parse(item.refreshAt))
        return item
      })
      return {
        asOf: new Date(from).toISOString(),
        items,
        refreshAt: Number.isFinite(first) ? new Date(first).toISOString() : null,
        maxAge: Number.isFinite(first) ? Math.floor((first - from) / 1000) : null,
      }
    },
    openWindows: windows,
    slots(range, minutes, opts = {}) {
      const { start, end } = endpoints(range)
      const span = timeRange(start, end, { timezone: zone, weekStartsOn: config.calendar.weekStartsOn })
      // Keep the original grid, even after a lunch break or a partial booking.
      const closed = span.subtract(windows(span))
      return span.slots(minutes, { ...opts, busy: [...closed, ...(opts.busy ?? []).map(endpoints)] })
    },
  })
}

/** Live clock, independent calendar and display settings. */
export function withConfig(options: ScopeOptions): WhennyScope {
  return scope(options)
}

/** A single clock snapshot shared by all operations in one request or job. */
export function context({ now, ...options }: ContextOptions): WhennyScope {
  if (!options.timezone || options.timezone === 'local') {
    throw new WhennyError('INVALID_TIMEZONE', 'Request contexts require an explicit time zone')
  }
  const reference = now === undefined ? Date.now() : typeof now === 'string'
    ? inZone(options.timezone, now).getTime() : parseDate(now).getTime()
  return scope(options, reference)
}
