# Whenny

[![CI](https://github.com/ZVN-DEV/whenny/actions/workflows/ci.yml/badge.svg)](https://github.com/ZVN-DEV/whenny/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/whenny.svg)](https://www.npmjs.com/package/whenny)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](https://www.npmjs.com/package/whenny)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

**[Documentation](https://whenny.dev)** | **[Demo](https://whenny.dev/demo)** | **[npm](https://www.npmjs.com/package/whenny)**

Whenny is an immutable TypeScript date library with no runtime dependencies. A business day after Friday might be Saturday, Monday, or Tuesday after a holiday. Define the workweek once and reuse it for scheduling and labels.

## Installation

```bash
npm install whenny
```

The [core guide](packages/whenny/README.md) covers the current source tree. Check your installed version before using unreleased APIs. React hooks and [editable CLI templates](packages/create-whenny/README.md) are optional.

## Server requests

Use one clock and calendar for a whole request. A ticket arrives an hour before closing on Friday. Monday is a holiday, so the remaining two hours carry over to Tuesday.

```ts
import { context } from 'whenny/server'

const w = context({
  timezone: 'America/New_York',
  now: '2026-03-06T16:00', // omit to capture the request time
  hours: { open: '09:00', close: '17:00' },
  holidays: ['2026-03-09'],
})

w.now().addBusinessHours(3).log                // 2026-03-10 11:00:00
w.today().range().prisma()                     // { gte: Date, lt: Date }
w.every('last business day').at('5pm').next() // Date
```

The [server guide](packages/whenny/SERVER.md) covers database filters, available appointments, recurring jobs, billing cycles and when to refresh a feed.

## Calendars and deadlines

```ts
import { whenny } from 'whenny'

const shop = whenny.withConfig({
  defaultTimezone: 'America/New_York',
  calendar: { holidays: ['2026-02-09'], weekStartsOn: 'monday' },
})
const paid = shop('2026-02-06T20:00Z')
const ships = paid.nextBusinessDay()
ships.xl                         // Tuesday, February 10th, 2026
ships.diff(paid, 'days')         // 4
paid.format('dddd')              // Friday
```

## Size-Based Formatting (Datewind)

Like Tailwind for dates. Simple properties instead of cryptic format strings:

```typescript
import { whenny } from 'whenny'

whenny(date).xs        // "2/3"
whenny(date).sm        // "Feb 3"
whenny(date).md        // "Feb 3, 2026"
whenny(date).lg        // "February 3rd, 2026"
whenny(date).xl        // "Tuesday, February 3rd, 2026"

whenny(date).clock     // "3:45 PM"
whenny(date).sortable  // "2026-02-03"
whenny(date).log       // "2026-02-03 15:45:30"
```

Compare with date-fns: `format(date, "EEEE, MMMM do, yyyy")` vs `whenny(date).xl`

## Smart & Relative Formatting

```typescript
// Automatically picks the best representation based on distance from now
whenny(date).smart({ for: 'America/New_York' })
// → "just now"           (< 1 min)
// → "5 minutes ago"      (< 1 hour)
// → "Yesterday at 3:45 PM"
// → "Monday at 9:00 AM"  (this week)
// → "Jan 15"             (this year)
// → "Jan 15, 2024"       (older)

// Classic relative time
whenny(date).relative()  // "5 minutes ago"
```

## Themes

One line changes how every date in your app looks:

```typescript
import { themes } from 'whenny/themes'
import { configure } from 'whenny'

configure(themes.slack)
```

Available presets: `casual`, `formal`, `slack`, `twitter`, `discord`, `github`, `minimal` and `technical`.

## Duration Formatting

```typescript
import { duration } from 'whenny'

duration(3661).long()      // "1 hour, 1 minute, 1 second"
duration(3661).compact()   // "1h 1m 1s"
duration(3661).clock()     // "1:01:01"
duration(3661).timer()     // "01:01:01"
duration(7200).human()     // "2 hours"
```

## Calendar Helpers

```typescript
import { calendar } from 'whenny'

calendar.isToday(date)            // true
calendar.isWeekend(date)          // false
calendar.isBusinessDay(date)      // true
calendar.daysUntil(futureDate)    // 7
calendar.addBusinessDays(date, 5) // Date (skips weekends)
```

## Date Comparison

```typescript
import { compare } from 'whenny'

compare(dateA, dateB).smart()   // "2 days before"
compare(dateA, dateB).days()    // -2
compare(dateA, dateB).hours()   // -48
```

## React Hooks

Auto-updating, SSR-safe hooks for React:

```tsx
import { useRelativeTime, useCountdown } from 'whenny-react'

function Comment({ createdAt }) {
  const time = useRelativeTime(createdAt)  // auto-updates
  return <span>{time}</span>               // "5 minutes ago"
}

function Sale({ endsAt }) {
  const { days, hours, minutes, seconds } = useCountdown(endsAt)
  return <span>{days}d {hours}h {minutes}m {seconds}s</span>
}
```

## Transfer Protocol (Server/Client Timezone Sync)

Keep the original time zone alongside the instant when sending a date to another machine.

```typescript
// Server: serialize with timezone context
import { createTransfer } from 'whenny'

const payload = createTransfer('2026-03-15T19:00:00Z', { timezone: 'America/New_York' })
// → { iso: "2026-03-15T19:00:00.000Z", originZone: "America/New_York", originOffset: -240 }

// Client: deserialize and format correctly
import { fromTransfer, whenny } from 'whenny'

const { date, originZone } = fromTransfer(payload)
whenny(date).inZone(originZone).clock  // "3:00 PM"
```

## Configuration

Pass a configuration to `configure()` at startup or to `whenny.withConfig()` for one customer.

```typescript
// whenny.config.ts
import { defineConfig } from 'whenny/config'

export default defineConfig({
  locale: 'en-US',
  relative: {
    justNow: 'moments ago',
    minutesAgo: (n) => `${n}m ago`,
    hoursAgo: (n) => `${n}h ago`,
  },
  styles: {
    xs: 'D/M',
    sm: 'D MMM',
    md: 'D MMM YYYY',
    lg: 'D MMMM YYYY',
    xl: 'dddd, D MMMM YYYY',
  },
  calendar: {
    weekStartsOn: 'monday',
    businessDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
  },
})
```

## MCP Server (AI Integration)

AI assistants like Claude can use Whenny's date functions directly via MCP:

```json
{
  "mcpServers": {
    "whenny": {
      "command": "npx",
      "args": ["create-whenny", "mcp"]
    }
  }
}
```

10 tools available: `whenny`, `format_datewind`, `format_smart`, `format_relative`, `format_duration`, `compare_dates`, `calendar_check`, `add_business_days`, `parse_natural`, `create_transfer`.

## Natural Language Parsing

```typescript
import { parse } from 'whenny/natural'

parse('tomorrow at 3pm')   // Date object
parse('next friday')       // Date object
parse('in 2 hours')        // Date object
parse('next business day at 3pm') // Respects the selected workweek and holidays
```

## Internationalization

10 built-in locales: `en`, `es`, `fr`, `de`, `ja`, `zh`, `pt`, `it`, `ko`, `ar`

```typescript
import { getLocale, registerLocale } from 'whenny'

const spanish = getLocale('es')

// Or register your own
registerLocale('custom', {
  justNow: 'right now',
  minutesAgo: (n) => `${n} min ago`,
  // ...
})
```

## Temporal API Support

Whenny accepts `Temporal.Instant` and `Temporal.ZonedDateTime` as inputs. It reads the instant from `epochMilliseconds`. Set the display zone separately.

```typescript
const instant = Temporal.Now.instant()
whenny(instant).lg  // works seamlessly
```

## CLI Commands

```bash
npx create-whenny init          # Initialize in your project
npx create-whenny add smart     # Add specific modules
npx create-whenny list          # List available modules
npx create-whenny diff          # Show changes from latest version
npx create-whenny mcp           # Start the MCP server
npx create-whenny test-install  # Full integration test
```

## Packages

| Package | Description | npm |
|---------|-------------|-----|
| [`whenny`](packages/whenny/) | Core date library (zero deps) | [![npm](https://img.shields.io/npm/v/whenny.svg)](https://www.npmjs.com/package/whenny) |
| [`whenny-react`](packages/whenny-react/) | React hooks (SSR-safe) | [![npm](https://img.shields.io/npm/v/whenny-react.svg)](https://www.npmjs.com/package/whenny-react) |
| [`create-whenny`](packages/create-whenny/) | CLI (shadcn-style install) | [![npm](https://img.shields.io/npm/v/create-whenny.svg)](https://www.npmjs.com/package/create-whenny) |

## Development

Run `npm ci` and `npm run build` first. Then run `npm test`, `npm run typecheck`, `npm run lint`, `npm run test:coverage` and `npm run test:packages`. The last command installs local archives and checks their TypeScript declarations, CJS and ESM exports, React hooks and CLI. It does not publish.

Run `npm run bench` for local timings, or `npm run bench -- /path/to/previous/dist/index.cjs` for a baseline. Keep Node, the time zone and the machine the same. The benchmark warms each path and reports the median of seven samples, not a guarantee of application latency.

## License

MIT

---

Built by [ZVN DEV](https://github.com/ZVN-DEV). Own your code. Configure your voice.
