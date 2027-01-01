# Whenny

**Dates that think like your app.** Whenny is an immutable TypeScript date library in the spirit of Moment.js. The core has no runtime dependencies.

[![CI](https://github.com/ZVN-DEV/whenny/actions/workflows/ci.yml/badge.svg)](https://github.com/ZVN-DEV/whenny/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/whenny.svg)](https://www.npmjs.com/package/whenny)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](https://www.npmjs.com/package/whenny)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

**[Documentation](https://whenny.dev)** | **[Demo](https://whenny.dev/demo)** | **[npm](https://www.npmjs.com/package/whenny)**

A subscription starts on January 31. It renews on February 28, then March 31. A support clock pauses overnight. A booking page skips the same holidays as the team taking appointments. **Whenny 2.0** lets you put those rules in your dates and reuse them across the app.

## Start with the published package

```sh
npm install whenny
```

This example works with **1.0.8**, the current npm release. Each operation returns a new date, so setting a reminder leaves the meeting alone.

```ts
import { whenny } from 'whenny'

const meeting = whenny('2027-03-16T19:00Z').inZone('America/New_York')
const reminder = meeting.subtract(30, 'minutes')

reminder.clock                     // 2:30 PM
meeting.clock                      // 3:00 PM
meeting.inZone('Asia/Tokyo').md    // Mar 17, 2027
meeting.format('ddd [at] h:mm A')  // Tue at 3:00 PM
```

Use `.xs` through `.xl` to fit the same date into a table or an invitation. Choose `.relative()` for elapsed time or `.smart({ for: viewerZone })` for a label that changes as a post gets older.

## Preview Whenny 2.0

The following examples use the **preview source**, including `whenny/server`. Those APIs aren’t in npm 1.0.8. To try them from this checkout, run `npm ci` and `npm run build`, then run `npm run start -w whenny-example` and open the server examples at `/server`.

### Give a deadline and its label the same rules

Support promises a reply within three working hours. A ticket arrives an hour before closing, and the team is off the next day.

```ts
import { context } from 'whenny/server'

const support = context({
  timezone: 'America/New_York',
  now: '2027-03-16T16:00', // Sample request
  hours: { open: '09:00', close: '17:00' },
  holidays: ['2027-03-17'],
  smart: {
    futureBuckets: [{ older: true, show: '[Reply by] ddd [at] h:mm A' }],
  },
})

const due = support.now().addBusinessHours(3)
due.smart()          // Reply by Thu at 11:00 AM
due.iso()            // 2027-03-18T15:00:00.000Z
support.now().clock  // 4:00 PM
```

Omit `now` to capture the request time once. Use `whenny.withConfig()` for an independent calendar with a live clock. Neither changes settings for other customers.

### Keep renewals anchored to signup

```ts
import { whenny } from 'whenny'

const signup = whenny.utc('2027-01-31')
const feb = signup.nextBillingDate()
const march = signup.nextBillingDate({ asOf: feb })

feb.sm                             // Feb 28
march.sm                           // Mar 31
signup.prorate(9900, '2027-02-14') // 4950 cents used
```

Always start from `signup`. The [server guide](packages/whenny/SERVER.md) explains rounding, calendar days versus elapsed time, and how to choose a billing period.

### Use the same calendar for jobs, queries and bookings

```ts
import { context } from 'whenny/server'

const w = context({ timezone: 'America/New_York', now: '2027-03-14T12:00' })

w.today().range().durationMs / 3_600_000  // 23 hours on this Sunday
w.today().range().prisma()                 // { gte: Date, lt: Date }
w.every('last business day').at('5pm').next()
w.slots(w.tomorrow().range(), 30, { limit: 3 })
```

Whenny returns query boundaries, run times and available slots. Your application runs the query, queues the job or confirms the booking.

### Send one refresh time for a whole feed

```ts
import { context } from 'whenny/server'

const w = context({ timezone: 'UTC', now: '2027-03-16T12:00Z' })
const posted = w.now().subtract(318, 'seconds')
const feed = w.smartFeed([posted, w.now()])

feed.items[0].display  // 5 minutes ago
feed.maxAge            // 42 seconds until the first label needs a refresh
```

Read the [core guide](packages/whenny/README.md) for custom label rules, comparisons and time zones. See [the 2.0 migration notes](packages/whenny/MIGRATION.md) before upgrading.

## Choose an integration

- [`whenny`](packages/whenny/README.md) handles date math, formatting, time zones, durations and comparisons. Import `parse` from `whenny/natural` for phrases like “tomorrow at 3pm”, or `slack` from `whenny/themes` for a compact label style.
- [`whenny-react`](packages/whenny-react/README.md) adds hooks for live timestamps, countdowns, time zone selection and date pickers.
- [`create-whenny`](packages/create-whenny/README.md) copies editable TypeScript modules into your project. The templates cover a subset of the npm library. The CLI also runs a local Model Context Protocol (MCP) server.

## Development

Run `npm ci` and `npm run build` first. Then run `npm test`, `npm run typecheck`, `npm run lint`, `npm run test:coverage` and `npm run test:packages`. The last command installs local archives and checks their TypeScript declarations, CJS and ESM exports, React hooks and CLI. It does not publish.

Run `npm run bench` for local timings, or `npm run bench -- /path/to/previous/dist/index.cjs` for a baseline. Keep Node, the time zone and the machine the same. The benchmark warms each path and reports the median of seven samples, not a guarantee of application latency.

## License

MIT

Built by [ZVN DEV](https://github.com/ZVN-DEV).
