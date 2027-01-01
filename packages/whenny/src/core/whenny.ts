/**
 * Whenny Core Class
 *
 * The main Whenny instance that wraps a Date and provides all formatting,
 * comparison, and manipulation methods.
 */

import type {
  DateInput,
  DateUnit,
  Inclusivity,
  Timezone,
  Whenny as WhennyInterface,
  WhennyComparison,
  WhennyDistance,
  WhennyConfig,
  TransferPayload,
  SmartOptions,
  RelativeOptions,
} from '../types'
import { getConfig } from '../config'
import {
  parseDate,
  isValidDate,
  getLocalTimezone,
  getTimezoneOffset,
  formatTimezoneOffset,
} from './utils'
import { renderFormat, formatISO } from './formatter'
import { relative } from '../relative'
import { inZone as parseInZone } from '../timezone'
import { getZonedParts, zonedDayBounds } from './zoned'
import { boundary, difference, monthLength, shift } from './operations'
import { shiftBusinessDays, getWeekStartNumber, isBusinessDate } from '../calendar/business'
import { smart, smartPayload } from '../smart'
import { compare, distance } from '../compare'
import { createTransfer } from '../transfer'
import { businessHoursBetween, addBusinessHours, isOpen, nextOpening, nextClosing } from '../server/hours'
import { periodRange, timeRange } from '../server/range'
import { billingPeriod, nextBillingDate, prorate, type BillingOptions, type ProrationOptions } from '../server/billing'
import { WhennyError } from '../errors'

interface InstanceOptions {
  timezone?: Timezone
  config?: WhennyConfig
  originZone?: Timezone
  reference?: number
  explicitZone?: boolean
}

/**
 * The Whenny class implementation
 */
class WhennyImpl implements WhennyInterface {
  private readonly _date: Date
  private readonly _timezone: Timezone
  private readonly _config: WhennyConfig
  private readonly _originZone: Timezone
  private readonly _reference?: number
  private readonly _explicitZone: boolean

  constructor(
    input: DateInput,
    options: InstanceOptions = {}
  ) {
    this._date = parseDate(input)
    this._config = options.config ?? getConfig()
    const zone = options.timezone ?? this._config.defaultTimezone
    this._timezone = zone === 'local' ? getLocalTimezone() : zone
    this._originZone = options.originZone ?? this._timezone
    this._reference = options.reference
    this._explicitZone = options.explicitZone ?? (zone !== 'local')
  }

  // ─────────────────────────────────────────────────────────
  // CORE METHODS
  // ─────────────────────────────────────────────────────────

  toDate(): Date {
    return new Date(this._date.getTime())
  }

  valueOf(): number {
    return this._date.getTime()
  }

  unix(): number {
    return Math.floor(this._date.getTime() / 1000)
  }

  toISO(): string {
    return formatISO(this._date)
  }

  isValid(): boolean {
    return isValidDate(this._date)
  }

  // ─────────────────────────────────────────────────────────
  // STYLE PROPERTIES (primary API - like Tailwind tokens)
  // ─────────────────────────────────────────────────────────

  /** Extra small: "2/3" - minimal numeric */
  get xs(): string {
    return this.format(this._config.styles.xs)
  }

  /** Small: "Feb 3" - abbreviated */
  get sm(): string {
    return this.format(this._config.styles.sm)
  }

  /** Medium: "Feb 3, 2026" - default readable */
  get md(): string {
    return this.format(this._config.styles.md)
  }

  /** Large: "February 3rd, 2026" - full names */
  get lg(): string {
    return this.format(this._config.styles.lg)
  }

  /** Extra large: "Tuesday, February 3rd, 2026" - includes weekday */
  get xl(): string {
    return this.format(this._config.styles.xl)
  }

  /** Time only: "3:30 PM" */
  get clock(): string {
    return this.format(this._config.styles.time)
  }

  /** Sortable: "2026-02-03" - machine-sortable */
  get sortable(): string {
    return this.format(this._config.styles.sortable)
  }

  /** Log format: "2026-02-03 15:30:45" - for logs */
  get log(): string {
    return this.format(this._config.styles.log)
  }

  // ─────────────────────────────────────────────────────────
  // FORMATTING (methods - for backward compat & custom)
  // ─────────────────────────────────────────────────────────

  format(template: string): string {
    return renderFormat(this._date, template, this._config, this._timezone, this.parts)
  }

  localized(options: Omit<Intl.DateTimeFormatOptions, 'timeZone'> = {}): string {
    try {
      return new Intl.DateTimeFormat(this._config.locale, { ...options, timeZone: this._timezone }).format(this._date)
    } catch {
      throw new WhennyError('INVALID_CONFIG', 'Invalid locale, zone or display options')
    }
  }

  short(): string {
    return this.format(this._config.formats.presets.short)
  }

  long(): string {
    return this.format(this._config.formats.presets.long)
  }

  iso(): string {
    return formatISO(this._date)
  }

  time(): string {
    return this.format(this._config.formats.presets.time)
  }

  datetime(): string {
    return this.format(this._config.formats.presets.datetime)
  }

  // ─────────────────────────────────────────────────────────
  // RELATIVE TIME
  // ─────────────────────────────────────────────────────────

  // Only a request context opts into interpreting bare ISO fields in
  // the selected zone. Plain whenny(input) keeps native parsing semantics.
  private instant(input: DateInput): Date {
    return this._reference !== undefined && typeof input === 'string'
      ? parseInZone(this._timezone, input) : parseDate(input)
  }

  private reference(from?: DateInput) {
    return from === undefined ? this._reference : this.instant(from)
  }

  relative(options?: RelativeOptions): string {
    return relative(this._date, { from: this.reference(options?.from), config: this._config, for: this._timezone })
  }

  fromNow(): string {
    return this.relative()
  }

  from(date: DateInput): string {
    return this.relative({ from: date })
  }

  since(date: DateInput): string {
    return this.from(date)
  }

  // ─────────────────────────────────────────────────────────
  // SMART FORMATTING
  // ─────────────────────────────────────────────────────────

  private smartOptions(options?: SmartOptions) {
    // Resolving a process-local zone for getters does not make it a viewer zone.
    return {
      for: options?.for ?? (this._explicitZone ? this._timezone : undefined),
      from: this.reference(options?.from),
      config: this._config,
    }
  }

  smart(options?: SmartOptions): string {
    return smart(this._date, this.smartOptions(options))
  }

  smartPayload(options?: SmartOptions) {
    return smartPayload(this._date, this.smartOptions(options))
  }

  // ─────────────────────────────────────────────────────────
  // COMPARISON
  // ─────────────────────────────────────────────────────────

  diff(other: DateInput, unit: DateUnit = 'milliseconds', precise = false): number {
    const value = difference(this._date, this.instant(other), unit, this._timezone)
    return precise ? value : Math.trunc(value) || 0
  }

  private order(other: DateInput, unit: DateUnit = 'millisecond'): number {
    const instant = this.instant(other).getTime()
    if (unit === 'millisecond' || unit === 'milliseconds') return Math.sign(this.valueOf() - instant)
    if (instant < this.startOf(unit).valueOf()) return 1
    if (instant > this.endOf(unit).valueOf()) return -1
    return 0
  }

  isSame(other: DateInput, unit?: DateUnit): boolean {
    return this.order(other, unit) === 0
  }

  isBefore(other: DateInput, unit?: DateUnit): boolean {
    return this.order(other, unit) < 0
  }

  isAfter(other: DateInput, unit?: DateUnit): boolean {
    return this.order(other, unit) > 0
  }

  isSameOrBefore(other: DateInput, unit?: DateUnit): boolean {
    return this.order(other, unit) <= 0
  }

  isSameOrAfter(other: DateInput, unit?: DateUnit): boolean {
    return this.order(other, unit) >= 0
  }

  isBetween(start: DateInput, end: DateInput, unit?: DateUnit, inclusivity: Inclusivity = '()'): boolean {
    const left = inclusivity[0] === '[' ? this.isSameOrAfter(start, unit) : this.isAfter(start, unit)
    return left && (inclusivity[1] === ']' ? this.isSameOrBefore(end, unit) : this.isBefore(end, unit))
  }

  to(date: DateInput): WhennyComparison {
    return compare(this._date, this.instant(date), this._config, this._timezone)
  }

  distance(date: DateInput): WhennyDistance {
    return distance(this._date, this.instant(date), this._config)
  }

  // ─────────────────────────────────────────────────────────
  // TIMEZONE
  // ─────────────────────────────────────────────────────────

  inZone(timezone: Timezone): WhennyInterface {
    return this.derive(this._date, timezone)
  }

  local(): WhennyInterface {
    return this.inZone(getLocalTimezone())
  }

  utc(): WhennyInterface {
    return this.inZone('UTC')
  }

  get zone(): Timezone {
    return this._timezone
  }

  get offset(): number {
    return getTimezoneOffset(this._date, this._timezone)
  }

  get offsetString(): string {
    return formatTimezoneOffset(this.offset)
  }

  // ─────────────────────────────────────────────────────────
  // TRANSFER PROTOCOL
  // ─────────────────────────────────────────────────────────

  transfer(): TransferPayload {
    return createTransfer(this._date, { timezone: this._originZone })
  }

  startOfDayInOrigin(): Date {
    return this.dayBoundsInOrigin().start
  }

  endOfDayInOrigin(): Date {
    return this.dayBoundsInOrigin().end
  }

  dayBoundsInOrigin() {
    return zonedDayBounds(this._date, this._originZone)
  }

  // The wrapped instant and zone never change, so all getters can share one conversion.
  private _parts?: ReturnType<typeof getZonedParts>

  private get parts() {
    return this._parts ??= getZonedParts(this._date, this._timezone)
  }

  get year(): number { return this.parts.year }
  get month(): number { return this.parts.month }
  get day(): number { return this.parts.day }
  get weekday(): number { return this.parts.weekday }
  get hour(): number { return this.parts.hour }
  get minute(): number { return this.parts.minute }
  get second(): number { return this.parts.second }
  get millisecond(): number { return this._date.getUTCMilliseconds() }

  quarter(): number {
    return Math.ceil(this.month / 3)
  }

  daysInMonth(): number {
    return monthLength(this.year, this.month)
  }

  isLeapYear(): boolean {
    return monthLength(this.year, 2) === 29
  }

  isBusinessDay(): boolean {
    return isBusinessDate(this.parts, this._config)
  }

  addBusinessDays(days: number): WhennyInterface {
    return this.derive(shiftBusinessDays(this._date, days, this._config, this._timezone))
  }

  subtractBusinessDays(days: number): WhennyInterface {
    return this.addBusinessDays(-days)
  }

  nextBusinessDay(): WhennyInterface {
    return this.addBusinessDays(1)
  }

  previousBusinessDay(): WhennyInterface {
    return this.addBusinessDays(-1)
  }

  isOpen(): boolean {
    return isOpen(this._date, this._timezone, this._config)
  }

  nextOpening(): WhennyInterface {
    return this.derive(nextOpening(this._date, this._timezone, this._config))
  }

  nextClosing(): WhennyInterface {
    return this.derive(nextClosing(this._date, this._timezone, this._config))
  }

  addBusinessHours(hours: number): WhennyInterface {
    return this.derive(addBusinessHours(this._date, hours, this._timezone, this._config))
  }

  subtractBusinessHours(hours: number): WhennyInterface {
    return this.addBusinessHours(-hours)
  }

  businessHoursUntil(other: DateInput): number {
    return businessHoursBetween(this._date, this.instant(other), this._timezone, this._config)
  }

  range(unit: DateUnit = 'day') {
    return periodRange(this._date, unit, this._timezone, this._config)
  }

  until(end: DateInput) {
    return timeRange(this._date, this.instant(end), {
      timezone: this._timezone, weekStartsOn: this._config.calendar.weekStartsOn,
    })
  }

  private cycle<T extends BillingOptions>(options?: T) {
    return options?.asOf === undefined ? options : { ...options, asOf: this.instant(options.asOf) }
  }

  billingPeriod(options?: BillingOptions) {
    return billingPeriod(this._date, this._timezone, this.cycle(options))
  }

  nextBillingDate(options?: BillingOptions): WhennyInterface {
    return this.derive(nextBillingDate(this._date, this._timezone, this.cycle(options)))
  }

  prorate(amount: number, cancellationDate: DateInput, options?: ProrationOptions): number {
    return prorate(this._date, amount, this.instant(cancellationDate), this._timezone, this.cycle(options))
  }

  private derive(date: Date, timezone?: Timezone): WhennyInterface {
    return new WhennyImpl(date, {
      timezone: timezone ?? this._timezone, config: this._config, originZone: this._originZone,
      reference: this._reference, explicitZone: timezone !== undefined || this._explicitZone,
    })
  }

  startOf(unit: DateUnit, options?: { in?: Timezone }): WhennyInterface {
    const zone = options?.in ?? this._timezone
    return this.derive(boundary(this._date, unit, zone, getWeekStartNumber(this._config), false), options?.in)
  }

  endOf(unit: DateUnit, options?: { in?: Timezone }): WhennyInterface {
    const zone = options?.in ?? this._timezone
    return this.derive(boundary(this._date, unit, zone, getWeekStartNumber(this._config), true), options?.in)
  }

  add(amount: number, unit: DateUnit): WhennyInterface {
    return this.derive(shift(this._date, amount, unit, this._timezone))
  }

  subtract(amount: number, unit: DateUnit): WhennyInterface {
    return this.add(-amount, unit)
  }
}

/**
 * Create a new Whenny instance
 */
export function createWhenny(
  input: DateInput,
  options?: InstanceOptions
): WhennyInterface {
  return new WhennyImpl(input, options)
}

/**
 * Create a Whenny instance for the current time
 */
export function now(options?: { timezone?: Timezone; config?: WhennyConfig }): WhennyInterface {
  return new WhennyImpl(new Date(), options)
}

/**
 * Create a Whenny instance for the current time in UTC
 */
export function utcNow(config?: WhennyConfig): WhennyInterface {
  return new WhennyImpl(new Date(), { timezone: 'UTC', config })
}

/**
 * Create a Whenny instance for the current local time
 */
export function localNow(config?: WhennyConfig): WhennyInterface {
  return new WhennyImpl(new Date(), { timezone: getLocalTimezone(), config })
}

/**
 * Create a Whenny instance in a specific timezone
 */
export function inZone(
  timezone: Timezone,
  dateString?: string,
  config?: WhennyConfig
): WhennyInterface {
  const date = parseInZone(timezone, dateString)
  return new WhennyImpl(date, { timezone, config, originZone: timezone })
}
