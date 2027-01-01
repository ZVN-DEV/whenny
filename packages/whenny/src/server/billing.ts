import { shift } from '../core/operations'
import { parseDate } from '../core/utils'
import { civilDayNumber, getZonedParts } from '../core/zoned'
import { assertValidDate, WhennyError } from '../errors'
import type { DateInput } from '../types'

export interface BillingOptions {
  /** Calendar unit to advance from the original anchor. Defaults to month. */
  unit?: 'day' | 'week' | 'month' | 'quarter' | 'year'
  /** Number of units per cycle. Defaults to 1. */
  interval?: number
  /** Select the period containing this instant. Defaults to the first period. */
  asOf?: DateInput
}

export interface BillingPeriod {
  start: Date
  /** Exclusive renewal instant. */
  end: Date
}

export interface ProrationOptions extends BillingOptions {
  /** Elapsed milliseconds (default), or local calendar dates crossed. */
  basis?: 'elapsed' | 'calendar'
  /** Applied to the used portion only. Defaults to half-up. */
  rounding?: 'half-up' | 'half-even' | 'floor' | 'ceil'
  /** Remaining is the exact complement of rounded usage. */
  portion?: 'used' | 'remaining'
}

/** Return the half-open billing period [start, end) containing asOf. */
export function billingPeriod(anchor: Date, zone: string, options: BillingOptions = {}): BillingPeriod {
  const { unit = 'month', interval = 1, asOf = anchor } = options
  assertValidDate(anchor, 'billingPeriod')
  if (!Number.isSafeInteger(interval) || interval < 1) {
    throw new WhennyError('INVALID_CONFIG', 'Billing interval must be a positive whole number')
  }
  if (!['day', 'week', 'month', 'quarter', 'year'].includes(unit)) {
    throw new WhennyError('INVALID_TIME_UNIT', 'Expected a calendar billing unit', { input: unit })
  }
  const reference = parseDate(asOf)
  if (reference < anchor) {
    throw new WhennyError('INVALID_DATE', 'Billing reference precedes the subscription anchor')
  }

  // Jump to the likely cycle instead of visiting every month since signup.
  // Always shift from the original anchor: Jan 31 -> Feb 28 -> Mar 31.
  const first = getZonedParts(anchor, zone)
  const current = +reference === +anchor ? first : getZonedParts(reference, zone)
  const units = unit === 'day' || unit === 'week'
    ? (civilDayNumber(current) - civilDayNumber(first)) / (unit === 'week' ? 7 : 1)
    : ((current.year - first.year) * 12 + current.month - first.month) /
      (unit === 'year' ? 12 : unit === 'quarter' ? 3 : 1)
  let index = Math.max(0, Math.floor(units / interval))
  const at = (n: number) => n === 0 ? new Date(anchor) : shift(anchor, n * interval, unit, zone)
  let start = at(index)
  // The local anniversary may not have occurred yet, or a date-line
  // jump may have collapsed two consecutive local dates to one instant.
  while (index > 0 && start > reference) start = at(--index)
  let end = at(index + 1)
  while (end <= reference) {
    start = end
    index++
    end = at(index + 1)
  }
  return { start, end }
}

export function nextBillingDate(anchor: Date, zone: string, options?: BillingOptions): Date {
  return billingPeriod(anchor, zone, options).end
}

/** Prorate a nonnegative, integer amount in minor units without floating-point rounding. */
export function prorate(
  anchor: Date,
  amount: number,
  cancellationDate: DateInput,
  zone: string,
  options: ProrationOptions = {}
): number {
  const { basis = 'elapsed', rounding = 'half-up', portion = 'used' } = options
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new WhennyError('INVALID_CONFIG', 'Expected a nonnegative safe integer amount in minor units')
  }
  if (!['elapsed', 'calendar'].includes(basis) || !['used', 'remaining'].includes(portion) ||
    !['floor', 'ceil', 'half-up', 'half-even'].includes(rounding)) {
    throw new WhennyError('INVALID_CONFIG', 'Unknown proration basis, portion or rounding policy')
  }
  const { start, end } = billingPeriod(anchor, zone, options)
  const stop = parseDate(cancellationDate)
  if (stop <= start) return portion === 'used' ? 0 : amount
  if (stop >= end) return portion === 'used' ? amount : 0

  const measure = (date: Date) => BigInt(basis === 'calendar'
    ? civilDayNumber(getZonedParts(date, zone)) : date.getTime())
  const origin = measure(start)
  const denominator = measure(end) - origin
  const numerator = BigInt(amount) * (measure(stop) - origin)
  let used = numerator / denominator
  const remainder = numerator % denominator
  const half = remainder * 2n
  if ((rounding === 'ceil' && remainder > 0n) ||
    (rounding === 'half-up' && half >= denominator) ||
    (rounding === 'half-even' && (half > denominator || (half === denominator && used % 2n !== 0n)))) {
    used++
  }
  return portion === 'used' ? Number(used) : amount - Number(used)
}
