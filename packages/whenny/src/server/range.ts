import type { DateInput, DateUnit, DayOfWeek, WhennyConfig } from '../types'
import { getWeekStartNumber } from '../calendar/business'
import { defaultConfig } from '../config'
import { boundary } from '../core/operations'
import { parseDate } from '../core/utils'
import { getZonedParts } from '../core/zoned'
import { WhennyError } from '../errors'

export interface RangeInput {
  readonly start: DateInput
  readonly end: DateInput
}

export interface RangeOptions {
  /** Used by splitBy; the endpoints themselves are instants. Defaults to UTC. */
  timezone?: string
  weekStartsOn?: DayOfWeek
}

export interface SlotOptions {
  /** Start-to-start spacing in elapsed minutes. Defaults to the slot length. */
  stepMinutes?: number
  busy?: readonly RangeInput[]
  /** Explicitly request only the first n matches. */
  limit?: number
}

/** A non-empty interval [start, end). Dates returned by this API are copies. */
export interface TimeRange extends RangeInput {
  readonly start: Date
  readonly end: Date
  readonly durationMs: number
  prisma(): { gte: Date; lt: Date }
  /**
   * Bind the endpoints as values, never interpolate them into SQL.
   * @example
   * const [start, end] = range.params()
   * await pg.query('SELECT * FROM orders WHERE created_at >= $1 AND created_at < $2', [start, end])
   * db.select().from(orders).where(and(gte(orders.createdAt, start), lt(orders.createdAt, end)))
   */
  params(): [Date, Date]
  toJSON(): { start: string; end: string }
  contains(instant: DateInput): boolean
  overlaps(other: RangeInput): boolean
  intersection(other: RangeInput): TimeRange | null
  subtract(busy: RangeInput | readonly RangeInput[]): TimeRange[]
  splitBy(unit: DateUnit, options?: RangeOptions): TimeRange[]
  slots(minutes: number, options?: SlotOptions): TimeRange[]
}

const MAX_WINDOWS = 10_000

function checkBounds(start: number, end: number) {
  if (!(start < end) || !Number.isSafeInteger(end - start) || end > 8.64e15 || start < -8.64e15) {
    throw new WhennyError('INVALID_DATE', 'Expected a non-empty time range with a finite, positive duration')
  }
}

function bounds(input: RangeInput): [number, number] {
  const start = parseDate(input.start).getTime()
  const end = parseDate(input.end).getTime()
  checkBounds(start, end)
  return [start, end]
}

// Sort a private copy and coalesce touching intervals. While no instant
// belongs to both, there is also no usable gap between them.
function merged(ranges: readonly RangeInput[]) {
  const result: [number, number][] = []
  for (const item of ranges.map(bounds).sort((a, b) => a[0] - b[0])) {
    const last = result[result.length - 1]
    if (last && item[0] <= last[1]) last[1] = Math.max(last[1], item[1])
    else result.push(item)
  }
  return result
}

function weekStart(day: DayOfWeek) {
  return getWeekStartNumber({ ...defaultConfig, calendar: { ...defaultConfig.calendar, weekStartsOn: day } })
}

function positive(value: number, name: string) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new WhennyError('INVALID_CONFIG', `${name} must be a positive integer`)
  }
}

function checkSize(count: number) {
  if (count > MAX_WINDOWS) {
    throw new WhennyError('INVALID_CONFIG', `At most ${MAX_WINDOWS} windows can be returned; narrow the range`)
  }
}

class Window implements TimeRange {
  constructor(
    private readonly from: number,
    private readonly until: number,
    private readonly zone: string,
    private readonly first: number
  ) {
    checkBounds(from, until)
    Object.freeze(this)
  }

  get start() { return new Date(this.from) }
  get end() { return new Date(this.until) }
  get durationMs() { return this.until - this.from }

  prisma() { return { gte: this.start, lt: this.end } }
  params(): [Date, Date] { return [this.start, this.end] }
  toJSON() { return { start: this.start.toISOString(), end: this.end.toISOString() } }

  contains(instant: DateInput) {
    const value = parseDate(instant).getTime()
    return this.from <= value && value < this.until
  }

  overlaps(other: RangeInput) {
    const [start, end] = bounds(other)
    return start < this.until && end > this.from
  }

  intersection(other: RangeInput) {
    const [start, end] = bounds(other)
    if (start >= this.until || end <= this.from) return null
    return new Window(Math.max(this.from, start), Math.min(this.until, end), this.zone, this.first)
  }

  subtract(busy: RangeInput | readonly RangeInput[]) {
    let cursor = this.from
    const result: TimeRange[] = []
    for (const [start, end] of merged('start' in busy ? [busy] : busy)) {
      if (start >= this.until) break
      if (start > cursor) result.push(new Window(cursor, start, this.zone, this.first))
      cursor = Math.max(cursor, end)
      if (cursor >= this.until) break
    }
    if (cursor < this.until) result.push(new Window(cursor, this.until, this.zone, this.first))
    return result
  }

  splitBy(unit: DateUnit, options: RangeOptions = {}) {
    const zone = options.timezone ?? this.zone
    if (zone !== this.zone) getZonedParts(this.start, zone)
    const first = options.weekStartsOn === undefined ? this.first : weekStart(options.weekStartsOn)
    const result: TimeRange[] = []
    let cursor = this.from
    while (cursor < this.until) {
      checkSize(result.length + 1)
      const next = boundary(new Date(cursor), unit, zone, first, true).getTime() + 1
      const stop = Math.min(next, this.until)
      result.push(new Window(cursor, stop, zone, first))
      cursor = stop
    }
    return result
  }

  slots(minutes: number, options: SlotOptions = {}) {
    const step = options.stepMinutes ?? minutes
    positive(minutes, 'minutes')
    positive(step, 'stepMinutes')
    if (options.limit !== undefined) {
      positive(options.limit, 'limit')
      checkSize(options.limit)
    }
    const size = minutes * 60_000
    const stride = step * 60_000
    const result: TimeRange[] = []
    for (const gap of this.subtract(options.busy ?? [])) {
      // Always align to the original grid, not the end of a busy interval.
      const index = Math.ceil((gap.start.getTime() - this.from) / stride)
      const last = gap.end.getTime() - size
      for (let t = this.from + index * stride; t <= last; t += stride) {
        checkSize(result.length + 1)
        result.push(new Window(t, t + size, this.zone, this.first))
        if (result.length === options.limit) return result
      }
    }
    return result
  }
}

export function timeRange(start: DateInput, end: DateInput, options: RangeOptions = {}): TimeRange {
  const zone = options.timezone ?? 'UTC'
  const from = parseDate(start)
  if (zone !== 'UTC') getZonedParts(from, zone)
  return new Window(from.getTime(), parseDate(end).getTime(), zone, weekStart(options.weekStartsOn ?? 'sunday'))
}

/** Resolve each boundary independently, even on days with missing or repeated hours. */
export function periodRange(date: Date, unit: DateUnit, zone: string, config: WhennyConfig): TimeRange {
  if (!Number.isFinite(date.getTime())) throw new WhennyError('INVALID_DATE', 'Expected a valid period date')
  const first = getWeekStartNumber(config)
  const start = boundary(date, unit, zone, first, false)
  const end = boundary(date, unit, zone, first, true)
  return new Window(start.getTime(), end.getTime() + 1, zone, first)
}

export function mergeRanges(ranges: readonly RangeInput[], options: RangeOptions = {}): TimeRange[] {
  return merged(ranges).map(([start, end]) => timeRange(start, end, options))
}
