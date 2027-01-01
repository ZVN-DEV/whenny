# Whenny

An immutable TypeScript date library in the spirit of Moment.js. No runtime dependencies. Use the same calendar to calculate deadlines and explain them to the person reading them.

[Documentation](https://whenny.dev/docs) · [Examples](https://whenny.dev/demo) · [Repository](https://github.com/ZVN-DEV/whenny)

## Install

```sh
npm install whenny
```

## On the server

```ts
import { context } from 'whenny/server'

const w = context({ timezone: 'America/New_York', now: '2026-03-06T16:00' })
w.now().addBusinessHours(3).log      // 2026-03-09 11:00:00
w('2026-03-08').range().durationMs  // 82800000 (23 hours)
w.now().subtract(318, 'seconds').smartPayload().refreshIn // 42
```

Omit `now` to snapshot the request time. On the server, `.smart()` without a viewer zone now respects the configured fallback (ISO by default). Use a context or pass `{ for: timezone }`. The [server guide](SERVER.md) covers queries, business hours, booking slots, schedules, billing and label refreshes.

## Give each shop its own calendar

```ts
import { whenny } from 'whenny'

const shop = whenny.withConfig({
  defaultTimezone: 'America/New_York',
  calendar: {
    weekStartsOn: 'monday',
    businessDays: ['tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    holidays: ['2026-02-07'],
  },
  smart: {
    futureBuckets: [
      { when: c => !c.isBusinessDay, show: c => 'Closed ' + c.format('ddd') },
      { within: 900, show: '[Starting soon]' },
      { within: 'tomorrow', show: '[Tomorrow at] h:mm A' },
      { older: true, show: 'ddd, MMM D' },
    ],
  },
})

const order = shop('2026-02-06T17:00:00Z')
order.nextBusinessDay().xl                   // Tuesday, February 10th, 2026
order.add(1, 'day').smart({ from: order })  // Closed Sat
order.clock                                  // 12:00 PM
```

Rules run in order. Numeric cutoffs are exclusive, in seconds. A string is a pattern (escape literal words in brackets); a callback returns the final label. It receives signed `secondsUntil` and `daysUntil`, the viewer's `zone`, `weekday` (Sunday = 0), `hour`, `minute`, `isBusinessDay` and `format(pattern)`. Use `buckets` for past/present and `futureBuckets` for future instants. Finish with `older: true` for a catch-all; unmatched dates return ISO.

Use `configure()` for app defaults or `whenny.withConfig()` for independent request or customer rules. Business shifts exclude the starting date. `calendar.businessDaysBetween` counts both dates. Supply holidays explicitly as local YYYY-MM-DD strings.

## Familiar operations, no mutation

```ts
import { whenny } from 'whenny'

const start = whenny.inZone('America/New_York', '2026-03-07T12:00')
const end = start.add(1, 'day')
end.diff(start, 'hours')                         // 23
end.diff(start, 'days')                          // 1
start.isBetween(start, end, 'day', '[)')          // true
start.endOf('quarter').sortable                  // 2026-03-31
start.daysInMonth()                              // 31
start.format('[Q]Q YYYY')                        // Q1 2026
```

`diff` is signed and truncates toward zero unless the third argument is true. Months use calendar anniversaries. `isSame`, `isBefore`, `isAfter`, `isSameOrBefore` and `isSameOrAfter` accept an optional unit. Instance `isBetween` defaults to open ends; the original standalone `calendar.isBetween` stays inclusive.

## Which time zone?

Use `whenny(instant).inZone(zone)` to change the display zone without moving the instant. Use `whenny.inZone(zone, '2026-09-01T09:00')` for a local appointment. Repeated wall times select the earlier instant; missing times advance by the gap. An explicit offset wins. Bare ISO dates passed to `whenny('YYYY-MM-DD')` retain native UTC-midnight semantics.

For an API round trip, send `createTransfer(instant, { timezone })` and restore with `whenny.fromTransfer(payload)`. Day bounds include the final millisecond and may span fewer or more than 24 hours. Transfer ISO timestamps require a timezone designator.

Use `.xs` through `.xl` for progressively longer dates, `.relative()` for distances, and `.smart()` for contextual labels. Import `parse` from `whenny/natural` or `slack` from `whenny/themes`. [whenny-react](https://www.npmjs.com/package/whenny-react) provides updating React hooks. [create-whenny](https://www.npmjs.com/package/create-whenny) provides editable templates and a local MCP server.

MIT
