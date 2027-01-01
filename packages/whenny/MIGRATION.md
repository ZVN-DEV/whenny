# Moving from Whenny 1.x to 2.0

This guide covers the 2.0 preview. If you use the published 1.0.8 package, you can already pass explicit time zones and offsets. The new `whenny/server` entry point requires the preview source.

Check your installed versions with `npm ls whenny whenny-react`. Plan to upgrade both packages together if you use the React hooks. Whenny 2.0 targets Node.js 18 or later.

## Give server labels a viewer zone

On a server, `whenny(date).smart()` could use the machine’s time zone in 1.x. In 2.0 it follows the same missing-zone policy as standalone `smart()`. By default, Whenny warns and returns an ISO timestamp. Browsers can still infer the local zone.

```ts
import { whenny } from 'whenny'

const posted = whenny('2027-03-16T19:00:00Z')
posted.smart({ for: 'America/New_York' })
posted.utc().smart()   // Explicitly display in UTC
posted.local().smart() // Explicitly use this machine’s zone
```

For a server request, create `const w = whenny.context({ timezone: viewerZone })` once and call `w(posted).smart()`. Each context has its own clock and configuration. Reserve `configure()` for application defaults.

## Choose between elapsed time and a calendar date

The default zone setting is now `local`. An explicit zone applies to arithmetic, comparisons and period boundaries as well as display. For example, a shift across the spring clock change in New York can last 23 hours.

```ts
import { whenny } from 'whenny'

const start = whenny.inZone('America/New_York', '2027-03-13T12:00')
start.add(1, 'day').clock     // 12:00 PM on March 14
start.add(24, 'hours').clock  // 1:00 PM on March 14
```

Use `.diff(other, 'days')` to count calendar dates and `.diff(other, 'hours', true)` for fractional elapsed hours. Check comparisons near midnight. The new `.isBetween()` excludes both boundaries by default; the standalone `calendar.isBetween()` still includes both.

Treat a bare ISO date passed to `whenny('2027-03-14')` as UTC midnight. In a request context, `w('2027-03-14')` means the start of that date in the request zone. Explicit offsets always identify an instant.

## Check stored values and format strings

- **Input validation:** Impossible ISO dates and non-finite offsets now throw. Give transfer timestamps an explicit `Z` or numeric offset. If a historical value lacks one, establish its source zone before converting it. Appending `Z` declares UTC.
- **Technical theme:** Timestamps now include numeric offsets, including `+00:00` in UTC. Use `.iso()` for a UTC string ending in `Z`.
- **Patterns:** `Q` and `Qo` format quarters, `X` formats Unix seconds and `x` formats milliseconds. Use brackets for literal text, as in `[Q]Q YYYY`.
- **Language:** Month names, weekdays and standard smart labels now use the configured language tables. Check translated labels and custom rule order.
- **Query ranges:** `dayBounds()` still includes the final millisecond. The new `.range()` uses the next boundary as an exclusive end. Pair it with `<`, not `<=`.

## If you copied CLI templates

Your local files don’t change when you upgrade an npm dependency. Compare the core and the modules you use before replacing anything. Review your calendar, time zone and custom labels together. The [server tools](SERVER.md) belong to the package, not to the editable templates.
