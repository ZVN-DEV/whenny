# Whenny

**Dates that think like your app.** Whenny brings Moment.js-style chaining to immutable TypeScript dates with no runtime dependencies. Use the same calendar to calculate a deadline and tell a customer when to expect a reply.

[Documentation](https://whenny.dev/docs) · [Examples](https://whenny.dev/demo) · [Repository](https://github.com/ZVN-DEV/whenny)

## Start with the published package

```sh
npm install whenny
```

Set a reminder without changing the meeting. This works with npm 1.0.8.

```ts
import { whenny } from 'whenny'

const meeting = whenny('2027-03-16T19:00Z').inZone('America/New_York')
meeting.subtract(30, 'minutes').clock  // 2:30 PM
meeting.clock                          // 3:00 PM
meeting.inZone('Asia/Tokyo').md        // Mar 17, 2027
```

### Format a timestamp for the person reading it

Use `.xs` through `.xl` when the space is fixed. Use `.smart()` when the age of the event matters more. A relative label updates the next time you format it.

```ts
import { whenny, compare, duration } from 'whenny'

const sent = whenny('2027-03-16T18:55Z').utc()
const read = sent.add(5, 'minutes')

sent.sm                        // Mar 16
sent.xl                        // Tuesday, March 16th, 2027
sent.smart({ from: read })     // 5 minutes ago
compare(sent, read).minutes()  // -5
duration(3661).compact()       // 1h 1m 1s
```

To change the defaults for your app, import `configure` from `whenny` and a preset such as `slack` from `whenny/themes`. Call `configure(slack)` at startup. Other presets include `casual`, `formal`, `twitter`, `discord`, `github`, `minimal` and `technical`.

## Preview Whenny 2.0

The examples below use the preview source. The 1.x package doesn’t include `whenny/server` or scoped calendars. Read the [migration guide](MIGRATION.md) if you already use Whenny.

### Share one clock across a request

```ts
import { context } from 'whenny/server'

const w = context({ timezone: 'America/New_York', now: '2026-03-06T16:00' })
w.now().addBusinessHours(3).log      // 2026-03-09 11:00:00
w('2026-03-08').range().durationMs  // 82800000 (23 hours)
w.now().subtract(318, 'seconds').smartPayload().refreshIn // 42
```

Omit `now` to snapshot the request time. On the server, `.smart()` without a viewer zone now respects the configured fallback (ISO by default). Use a context or pass `{ for: timezone }`. The [server guide](SERVER.md) covers queries, business hours, booking slots, schedules, billing and label refreshes.

### Give each shop its own calendar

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

### Count days or hours across a clock change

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

### Choose a time zone

Use `whenny(instant).inZone(zone)` to change the display zone without moving the instant. Use `whenny.inZone(zone, '2026-09-01T09:00')` for a local appointment. Repeated wall times select the earlier instant; missing times advance by the gap. An explicit offset wins. Bare ISO dates passed to `whenny('YYYY-MM-DD')` retain native UTC-midnight semantics.

For an API round trip, send `createTransfer(instant, { timezone })` and restore with `whenny.fromTransfer(payload)`. Day bounds include the final millisecond and may span fewer or more than 24 hours. Transfer ISO timestamps require a timezone designator.

### Parse and display local dates

Import `parse` from `whenny/natural` for English phrases. In 2.0, use a request context to resolve phrases such as “next business day at 9am” against your own calendar. Check for `null` when a phrase doesn’t match.

Whenny accepts `Temporal.Instant` and `Temporal.ZonedDateTime` via `epochMilliseconds`. Choose the display zone separately. Use `.localized()` for regional formats. Whenny’s built-in labels cover English, Spanish, French, German, Japanese, Chinese, Portuguese, Italian, Korean and Arabic.

For live timestamps and countdowns, see [whenny-react](https://www.npmjs.com/package/whenny-react). For editable templates and local MCP tools, see [create-whenny](https://www.npmjs.com/package/create-whenny).

MIT
