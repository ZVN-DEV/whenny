# Whenny on the server: 2.0 preview

Use a customer’s calendar to find the next appointment, query a local day and tell support when to reply. These examples use the 2.0 preview source. The published 1.0.8 package doesn’t export `whenny/server`.

Create one context per request, job or replay. The examples below share this one:

```ts
import { context } from 'whenny/server'

const w = context({
  timezone: 'America/New_York',
  locale: 'en-US',
  now: '2026-03-06T16:00', // Friday. Omit for the actual request time.
  hours: { open: '09:00', close: '17:00' },
  holidays: ['2026-03-09'],
})
```

`whenny.context()` from the main package is equivalent. A context reads the clock once. Calling `w.now()` after an await gives the same instant. Use `whenny.withConfig()` for a live clock. Both start from library defaults and leave global configuration alone.

- A context requires a named zone or UTC. Bare ISO dates and times passed to `w(...)` are wall times there. Explicit offsets, epoch milliseconds and Dates preserve the instant. Plain `whenny(input)` and `withConfig` retain native input parsing.
- Use `w.fromTransfer(payload)` to display an event in the viewer's zone while keeping the sender's zone for `.dayBoundsInOrigin()`. Use `w.parse('next business day at 9am')` for supported natural phrases; check for `null`.
- Use `.localized({ dateStyle: 'long' })` for the runtime's regional format. Whenny's own month, weekday and relative labels use its language tables, with English as the fallback. Explicit label rules take priority.

## Query a local day

```ts
const day = w('2026-03-08').range()
day.durationMs / 3_600_000 // 23
day.toJSON() // { start: '2026-03-08T05:00:00.000Z', end: '2026-03-09T04:00:00.000Z' }

const where = { createdAt: day.prisma() } // { createdAt: { gte: Date, lt: Date } }
const [start, end] = day.params()          // Date values for a driver or query builder
```

Use inclusive start and exclusive end so an event right at midnight appears once. For today, use `w.range()` or `whenny.today(zone).range()`. Try `w.range('week')` for the configured work calendar's week. The older `dayBounds()` returns an **inclusive** end and is not interchangeable.

Examples for a timestamp column representing instants, with your own clients and schema:

```ts
await prisma.order.findMany({ where })
await pg.query('SELECT * FROM orders WHERE created_at >= $1 AND created_at < $2', day.params())
await db.select().from(orders).where(and(gte(orders.createdAt, start), lt(orders.createdAt, end)))
```

See [Prisma filters](https://www.prisma.io/docs/orm/v7/reference/prisma-client-reference), [node-postgres parameters](https://node-postgres.com/features/queries) and [Drizzle operators](https://orm.drizzle.team/docs/operators). Whenny returns values; it never connects to the database.

Use `startDate.until(endDate)` or `timeRange(start, end)` for arbitrary, nonempty intervals. Pass instants to standalone ranges and range comparisons. `splitBy('day')` uses the range's zone (UTC by default for standalone ranges). `contains`, `overlaps`, `intersection` and `subtract` share the same boundary convention. `mergeRanges` coalesces touching or overlapping intervals.

## Give support and booking the same opening hours

```ts
const ticket = w.now()
ticket.isOpen()                                  // true
ticket.nextClosing().log                        // 2026-03-06 17:00:00
ticket.nextOpening().log                        // 2026-03-10 09:00:00
const replyBy = ticket.addBusinessHours(3)       // Tuesday at 11am
ticket.businessHoursUntil(replyBy)               // 3
replyBy.subtractBusinessHours(3).iso() === ticket.iso() // true

const span = ticket.until(ticket.add(4, 'days'))
const busy = [ticket.until(ticket.add(20, 'minutes'))]
const slots = w.slots(span, 30, { busy, limit: 3 })
slots.map(s => w(s.start).log) // Friday 16:30, Tuesday 09:00 and 09:30
```

Defaults are Monday to Friday, 09:00 to 17:00. Set `calendar.businessDays` to change the workweek. Pass closures as local YYYY-MM-DD strings in `holidays` or `calendar.holidays`, not both. `hours` accepts a shift, a list of shifts for breaks, or a weekday map such as `{ monday: [{ open: '09:00', close: '12:00' }, { open: '13:00', close: '17:00' }] }`. Omitted days in a map are closed. Split overnight shifts at 24:00 and 00:00. Holidays and non-working days still close the entire day.

Opening is inclusive and closing is exclusive. Both next-boundary methods look strictly ahead. Business hours count elapsed time while open, including a repeated hour and excluding a skipped hour. A deadline can land exactly at closing. Calculations scan at most 3,660 local dates.

`w.openWindows(span)` gives the clipped shifts. `span.slots(30)` ignores opening hours; `w.slots(span, 30)` applies them. Slot starts stay on a grid from the start of the range; use `stepMinutes` to change spacing. Slot and split results are capped at 10,000. Recheck availability when saving a booking.

## Find dates for a job

```ts
w.every('second Tuesday').at('9am').next()             // 2026-03-10T13:00:00.000Z
w.every('last business day of month').at('5pm').next(12)
w.every('weekdays').at('8:30am').between('2026-03-09', '2026-03-16')
```

A schedule returns Dates, starts no timers and keeps no cursor. `next()` looks strictly after its captured reference. Pass `{ from: lastRun }` to `every` to resume. `between` includes the start and excludes the end; bare dates use the schedule zone. `weekdays` means Monday to Friday, while `business day` uses your workweek and holidays.

Other rules include `daily`, `2 weeks`, `monthly`, `yearly`, weekday names, first through fifth or last weekday of the month, and `last day`. Missing dates and absent fifth weekdays are skipped. A missing clock time moves forward by the gap and a repeated time uses the earlier instant. Calls throw above 1,000 results or 10,000 candidate periods.

## Anchor renewals to the original signup

```ts
const signup = w.utc('2027-01-31')
signup.nextBillingDate().sortable                         // 2027-02-28
signup.nextBillingDate({ asOf: '2027-02-28' }).sortable   // 2027-03-31
signup.prorate(9900, '2027-02-14')                        // 4950 used
```

Keep the original anchor. `billingPeriod()` returns the first cycle as `{ start, end }` with an exclusive end. Pass `asOf` to select a later cycle on any billing method. The default is one month; use `unit` (day, week, month, quarter, year) and a positive integer `interval` to change it.

Pass a nonnegative safe integer in minor units. The default uses elapsed milliseconds. With `basis: 'calendar'`, local dates crossed count instead; partial days do not. The cancellation instant is clipped to the selected period. Usage rounds half-up unless you specify `half-even`, `floor` or `ceil`. With `portion: 'remaining'` you get the original amount minus rounded usage.

## Send a label and its refresh time

```ts
const posted = ticket.subtract(318, 'seconds')
posted.smartPayload()
// { display: '5 minutes ago', iso: '2026-03-06T20:54:42.000Z',
//   refreshIn: 42, refreshAt: '2026-03-06T21:00:42.000Z' }

const feed = w.smartFeed([posted, ticket])
feed.maxAge // 42
```

Schedule one refresh at the earliest `feed.refreshAt`. Recreate the context on refresh. Each item's `refreshIn` rounds seconds up. The feed's `maxAge` rounds down, and only describes label freshness. Cache separately for each viewer, locale and calendar. Static labels return null refresh fields. Custom predicates and renderers are rechecked within a second.

**Upgrading from 1.x?** See the [2.0 migration guide](MIGRATION.md) for the server fallback when a viewer zone is missing, stricter transfer inputs and changes to calendar arithmetic.
