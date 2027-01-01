/**
 * Whenny Documentation Generator
 *
 * Generates Whenny-Dates-Agents.md based on installed modules.
 * Updates automatically when modules are added.
 */

import fs from 'fs-extra'
import path from 'path'

interface ModuleDoc {
  name: string
  title: string
  description: string
  examples: string
  configSection?: string
}

const MODULE_DOCS: Record<string, ModuleDoc> = {
  core: {
    name: 'core',
    title: 'Core',
    description: 'Create immutable dates, change time zones and format the result.',
    examples: `\`\`\`ts
import { whenny } from '@/lib/whenny'

const start = whenny.utc('2027-01-31T12:00Z')
start.add(1, 'month').md     // "Feb 28, 2027"
start.md                     // "Jan 31, 2027"
start.inZone('Asia/Tokyo').clock // "9:00 PM"
start.format('{weekday}, {monthFull} {day}') // "Sunday, January 31"
start.toISO()                // "2027-01-31T12:00:00.000Z"
\`\`\``,
    configSection: `### Core Configuration

\`\`\`ts
// In whenny.config.ts, merge these settings with your existing config.
import type { WhennyUserConfig } from '@/lib/whenny'

const config: WhennyUserConfig = {
  defaultTimezone: 'local',  // Use your runtime's local zone, or set an IANA zone
  formats: {
    presets: {
      short: '{monthShort} {day}',
      long: '{monthFull} {day}, {year}',
      time: '{hour}:{minute} {AMPM}',
    },
    hour12: true,            // Use 12-hour format
  },
}
export default config
\`\`\``,
  },

  relative: {
    name: 'relative',
    title: 'Relative Time',
    description: 'Format dates as human-readable relative time strings like "5 minutes ago" or "in 2 hours".',
    examples: `\`\`\`ts
import { relative, fromNow } from '@/lib/whenny'

const from = '2027-01-31T12:00Z'
relative('2027-01-31T11:55Z', { from }) // "5 minutes ago"
relative('2027-01-31T14:00Z', { from }) // "in 2 hours"
fromNow(Date.now() - 60_000)             // "1 minute ago"
\`\`\``,
    configSection: `### Relative Time Configuration

\`\`\`ts
// In whenny.config.ts, merge these settings with your existing config.
import type { WhennyUserConfig } from '@/lib/whenny'

const config: WhennyUserConfig = {
  relative: {
    justNow: 'just now',
    // Customize any of these:
    secondsAgo: (n) => \`\${n} seconds ago\`,
    minutesAgo: (n) => \`\${n}m ago\`,      // Compact style
    hoursAgo: (n) => \`\${n}h ago\`,
    yesterday: 'yesterday',
    tomorrow: 'tomorrow',
    thresholds: {
      justNow: 30,    // Seconds before showing "just now"
      seconds: 60,    // Seconds before switching to minutes
      minutes: 3600,  // Seconds before switching to hours
      // ... etc
    },
  },
}
export default config
\`\`\``,
  },

  smart: {
    name: 'smart',
    title: 'Smart Formatting',
    description: 'Set rules for when a label switches from minutes ago to a clock time or a date.',
    examples: `\`\`\`ts
import { smart } from '@/lib/whenny'

const options = { from: '2027-01-01T06:30Z', for: 'America/New_York' }
smart('2027-01-01T06:25Z', options) // "5 minutes ago"
smart('2027-01-01T02:30Z', options) // "Yesterday at 9:30 PM"
\`\`\``,
    configSection: `### Smart Formatting Configuration

\`\`\`ts
// In whenny.config.ts, merge these settings with your existing config.
import type { WhennyUserConfig } from '@/lib/whenny'

const config: WhennyUserConfig = {
  smart: {
    buckets: [
      { within: 'minute', show: 'just now' },
      { within: 'hour', show: 'relative' },      // Uses relative module
      { within: 'today', show: '{time}' },
      { within: 'yesterday', show: 'Yesterday at {time}' },
      { within: 'week', show: '{weekday} at {time}' },
      { within: 'year', show: '{monthShort} {day}' },
      { older: true, show: '{monthShort} {day}, {year}' },
    ],
  },
}
export default config
\`\`\``,
  },

  compare: {
    name: 'compare',
    title: 'Compare & Distance',
    description: 'Compare two dates and get human-readable descriptions or numeric differences.',
    examples: `\`\`\`ts
import { compare, distance } from '@/lib/whenny'

const meeting = '2024-01-20T14:00:00'
const deadline = '2024-01-15T09:00:00'

// Human-readable comparison
compare(meeting, deadline).smart()      // "5 days after"
compare(deadline, meeting).smart()      // "5 days before"

// Numeric differences
compare(meeting, deadline).days()       // 5
compare(meeting, deadline).hours()      // 125
compare(meeting, deadline).minutes()    // 7500

// Boolean checks
compare(meeting, deadline).isAfter()    // true
compare(meeting, deadline).isBefore()   // false
compare(meeting, deadline).isSame('day') // false

// Distance (always positive)
distance(meeting, deadline).human()     // "5 days"
distance(meeting, deadline).exact()     // "5 days, 5 hours"
distance(meeting, deadline).totalSeconds // 450000
\`\`\``,
  },

  duration: {
    name: 'duration',
    title: 'Duration',
    description: 'Turn seconds into a clock, a compact label or a phrase.',
    examples: `\`\`\`ts
import { duration, durationBetween, until, since } from '@/lib/whenny'

// Format seconds as duration
duration(3661).long()                   // "1 hour, 1 minute, 1 second"
duration(3661).compact()                // "1h 1m 1s"
duration(3661).clock()                  // "1:01:01"
duration(3661).human()                  // "about 1 hour"

// Short durations
duration(125).clock()                   // "2:05"

// Access components
const d = duration(3661)
d.hours          // 1
d.minutes        // 1
d.seconds        // 1
d.totalSeconds   // 3661

// Duration between dates
durationBetween('2024-01-15', '2024-01-16').long()

// Countdown helpers
until(Date.now() + 3_600_000).human()
since(Date.now() - 90_000).compact()
\`\`\``,
    configSection: `### Duration Configuration

\`\`\`ts
// In whenny.config.ts, merge these settings with your existing config.
import type { WhennyUserConfig } from '@/lib/whenny'

const config: WhennyUserConfig = {
  duration: {
    long: {
      hours: (n) => \`\${n} hour\${n === 1 ? '' : 's'}\`,
      minutes: (n) => \`\${n} minute\${n === 1 ? '' : 's'}\`,
      seconds: (n) => \`\${n} second\${n === 1 ? '' : 's'}\`,
      separator: ', ',
    },
    compact: {
      hours: (n) => \`\${n}h\`,
      minutes: (n) => \`\${n}m\`,
      seconds: (n) => \`\${n}s\`,
      separator: ' ',
    },
    defaultStyle: 'long',
  },
}
export default config
\`\`\``,
  },

  timezone: {
    name: 'timezone',
    title: 'Timezone',
    description: 'Find UTC offsets and local day boundaries in a named time zone.',
    examples: `\`\`\`ts
import { local, offset, dayBounds, isTodayIn, tz } from '@/lib/whenny'

// Get user's local timezone
local()                                 // Runtime zone

// Get UTC offset in minutes
offset('America/New_York')              // -300 (EST) or -240 (EDT)
offset('Europe/London')                 // 0 or 60 (DST)
offset('Asia/Tokyo')                    // 540

// Get day boundaries in a timezone
const bounds = dayBounds({ for: 'America/Los_Angeles' })
bounds.start  // Start of day in LA (as UTC Date)
bounds.end    // End of day in LA (as UTC Date)

// With specific date
dayBounds({ date: '2024-01-15', for: 'Europe/Paris' })

// Check if a UTC date is "today" in a timezone
isTodayIn(new Date(), 'Asia/Tokyo')     // true/false

// Namespace shortcuts
tz.local()
tz.offset('UTC')
tz.dayBounds({ for: 'America/Chicago' })
\`\`\``,
  },

  calendar: {
    name: 'calendar',
    title: 'Calendar',
    description: 'Count working days and skip holidays on your calendar.',
    examples: `\`\`\`ts
import { calendar, createConfig, whenny } from '@/lib/whenny'

const workshop = createConfig({
  defaultTimezone: 'America/New_York',
  calendar: {
    businessDays: ['tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    holidays: ['2027-01-01'],
  },
})
const order = '2026-12-31T17:00:00Z'
const ships = calendar.nextBusinessDay(order, workshop)
whenny(ships).inZone('America/New_York').sortable // "2027-01-02"
calendar.businessDaysBetween(order, ships, workshop) // 2, both dates count
calendar.isBusinessDay('2027-01-01T17:00:00Z', workshop) // false

// Omit the last argument to use your project calendar.
calendar.startOf(order, 'week')
calendar.endOf(order, 'day')
calendar.addBusinessDays(order, 3)
calendar.subtractBusinessDays(order, 1)
\`\`\``,
    configSection: `### Calendar Configuration

\`\`\`ts
// In whenny.config.ts, merge these settings with your existing config.
import type { WhennyUserConfig } from '@/lib/whenny'

const config: WhennyUserConfig = {
  calendar: {
    weekStartsOn: 'sunday',  // or 'monday'
    businessDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
    holidays: ['2027-01-01'],
  },
}
export default config
\`\`\``,
  },

  transfer: {
    name: 'transfer',
    title: 'Transfer Protocol',
    description: 'Keep the original time zone when sending timestamps between browser and server.',
    examples: `\`\`\`ts
import { createTransfer, fromTransfer, whenny } from '@/lib/whenny'

// Send the exact instant with its original time zone.
const payload = createTransfer('2027-01-01T02:30Z', {
  timezone: 'America/New_York',
})

// On receipt, choose which calendar to show.
const { date, originZone } = fromTransfer(payload)
whenny(date).inZone(originZone).sortable // "2026-12-31"
whenny(date).inZone('Asia/Tokyo').sortable // "2027-01-01"
fromTransfer(payload).dayBoundsInOrigin() // { start, end }
\`\`\``,
  },

  natural: {
    name: 'natural',
    title: 'Natural Language',
    description: 'Parse human-friendly date expressions like "tomorrow at 3pm" or "next friday".',
    examples: `\`\`\`ts
import { parse, canParse, natural } from '@/lib/whenny'

// Basic expressions
parse('now')                              // Current date/time
parse('today')                            // Start of today
parse('tomorrow')                         // Start of tomorrow
parse('yesterday')                        // Start of yesterday

// Relative expressions
parse('in 5 minutes')                     // 5 minutes from now
parse('in 2 hours')                       // 2 hours from now
parse('in 3 days')                        // 3 days from now
parse('5 minutes ago')                    // 5 minutes ago
parse('2 days ago')                       // 2 days ago

// Named days
parse('next friday')                      // Next Friday
parse('next monday')                      // Next Monday
parse('next week')                        // Start of next week
parse('next month')                       // Start of next month

// Time of day
parse('tomorrow at 3pm')                  // Tomorrow at 3:00 PM
parse('tomorrow at 3:30pm')               // Tomorrow at 3:30 PM
parse('next friday at 9am')               // Next Friday at 9:00 AM
parse('tomorrow morning')                 // Tomorrow at 9:00 AM
parse('tomorrow afternoon')               // Tomorrow at 2:00 PM
parse('tomorrow evening')                 // Tomorrow at 6:00 PM

// End of period
parse('end of month')                     // Last day of month
parse('end of year')                      // December 31st

// Check if parseable
canParse('tomorrow at 3pm')               // true
canParse('gibberish')                     // false

// With custom reference date
parse('tomorrow', { from: new Date('2024-01-15') })
\`\`\``,
    configSection: `### Natural Language Configuration

\`\`\`ts
// In whenny.config.ts, merge these settings with your existing config.
import type { WhennyUserConfig } from '@/lib/whenny'

const config: WhennyUserConfig = {
  natural: {
    morning: 9,      // "morning" = 9:00 AM
    afternoon: 14,   // "afternoon" = 2:00 PM
    evening: 18,     // "evening" = 6:00 PM
    night: 21,       // "night" = 9:00 PM
  },
}
export default config
\`\`\``,
  },

  react: {
    name: 'react',
    title: 'React Hooks',
    description: 'React integration with auto-updating hooks for relative time and countdowns.',
    examples: `\`\`\`tsx
import { useRelativeTime, useCountdown, useDateFormatter } from '@/lib/whenny'

function Comment({ createdAt }: { createdAt: Date }) {
  const label = useRelativeTime(createdAt, { updateInterval: 10_000, smart: true })
  return <span>{label}</span>
}

function Launch({ launchDate }: { launchDate: Date }) {
  const countdown = useCountdown(launchDate)
  const format = useDateFormatter()
  return (
    <p>
      {format(launchDate).lg}: {countdown.isExpired ? 'Live' : countdown.formatted}
    </p>
  )
}
\`\`\``,
  },

  constants: {
    name: 'constants',
    title: 'Constants',
    description: 'Look up time zone names, format patterns and duration units.',
    examples: `\`\`\`ts
import {
  TIMEZONES, TIMEZONE_REGIONS, COMMON_TIMEZONES, TIMEZONE_ABBREVIATIONS,
  FORMAT_PATTERNS, DURATION_MS, DURATION_SEC, TIME_UNITS,
  WEEKDAYS, MONTHS, isLeapYear, getDaysInMonth
} from '@/lib/whenny'

// Bundled time zone names
TIMEZONES.length
TIMEZONES.includes('America/New_York')  // true

// === Timezones by Region ===
TIMEZONE_REGIONS.America
TIMEZONE_REGIONS.Europe
TIMEZONE_REGIONS.Asia

// === Common Timezones by Country ===
COMMON_TIMEZONES.US    // US timezones (ET, CT, MT, PT, AK, HI)
COMMON_TIMEZONES.EU    // European timezones
COMMON_TIMEZONES.Asia  // Major Asian timezones

// === Timezone Abbreviations ===
TIMEZONE_ABBREVIATIONS.EST   // 'America/New_York'
TIMEZONE_ABBREVIATIONS.PST   // 'America/Los_Angeles'
TIMEZONE_ABBREVIATIONS.JST   // 'Asia/Tokyo'
TIMEZONE_ABBREVIATIONS.GMT   // 'Europe/London'

// === Format Patterns ===
FORMAT_PATTERNS.ISO_8601        // '{year}-{month}-{day}T{hour24}:{minute}:{second}Z'
FORMAT_PATTERNS.US_DATE         // '{month}/{day}/{year}'
FORMAT_PATTERNS.EU_DATE         // '{day}/{month}/{year}'
FORMAT_PATTERNS.FRIENDLY_DATE   // '{weekday}, {monthFull} {day}'
FORMAT_PATTERNS.LOG             // '{year}-{month}-{day} {hour24}:{minute}:{second}'

// === Duration Constants ===
DURATION_MS.SECOND              // 1000
DURATION_MS.MINUTE              // 60000
DURATION_MS.HOUR                // 3600000
DURATION_MS.DAY                 // 86400000

DURATION_SEC.MINUTE             // 60
DURATION_SEC.HOUR               // 3600
DURATION_SEC.DAY                // 86400

// === Weekdays & Months ===
WEEKDAYS.NAMES                  // ['Sunday', 'Monday', ...]
WEEKDAYS.NAMES_SHORT            // ['Sun', 'Mon', ...]
MONTHS.NAMES                    // ['January', 'February', ...]
MONTHS.DAYS                     // [31, 28, 31, ...] (days per month)

// === Leap Year Helpers ===
isLeapYear(2024)                // true
isLeapYear(2023)                // false
getDaysInMonth(2024, 2)         // 29 (February in leap year)
getDaysInMonth(2023, 2)         // 28
\`\`\``,
  },
}

/**
 * Generate the Whenny-Dates-Agents.md documentation file
 */
export function generateDocsContent(modules: string[]): string {
  const now = new Date()
  const timestamp = now.toISOString().replace('T', ' ').slice(0, 19) + ' UTC'

  let content = `# Whenny Date Modules Reference

> Auto-generated documentation for your installed Whenny modules.
> Last updated: ${timestamp}

## Use the modules in this project

These files are editable TypeScript, not the full npm library. The imports below assume you are working from the project root. Examples use the default settings unless they define their own rules.

\`\`\`ts
import { whenny } from '@/lib/whenny'

const meeting = whenny.utc('2027-01-01T02:30Z')
meeting.inZone('America/New_York').md // "Dec 31, 2026"
meeting.md                            // "Jan 1, 2027"
\`\`\`

## Installed modules

`

  // Add list of installed modules
  const installedModules = modules.filter(m => MODULE_DOCS[m])
  content += installedModules.map(m => `- **${MODULE_DOCS[m].title}** - ${MODULE_DOCS[m].description}`).join('\n')
  content += '\n\n---\n\n'

  // Add detailed documentation for each module
  for (const moduleName of installedModules) {
    const doc = MODULE_DOCS[moduleName]
    if (!doc) continue

    content += `## ${doc.title}\n\n`
    content += `${doc.description}\n\n`
    content += `### Examples\n\n`
    content += `${doc.examples}\n\n`

    if (doc.configSection) {
      content += `${doc.configSection}\n\n`
    }

    content += `---\n\n`
  }

  // Add MCP section if any modules are installed
  content += `## Optional local MCP server

The CLI serves date tools over standard input and output via the Model Context Protocol (MCP). It uses its bundled library, not the files or configuration in this project.

### Setup for Claude Desktop

Add to your Claude Desktop config (\`claude_desktop_config.json\`):

\`\`\`json
{
  "mcpServers": {
    "whenny": {
      "command": "npx",
      "args": ["create-whenny", "mcp"]
    }
  }
}
\`\`\`

### Available MCP Tools

| Tool | Description |
|------|-------------|
| \`whenny\` | Create a date instance |
| \`format_datewind\` | Format with size-based styles (xs, sm, md, lg, xl) |
| \`format_smart\` | Context-aware smart formatting |
| \`format_relative\` | Relative time formatting |
| \`format_duration\` | Duration formatting |
| \`compare_dates\` | Compare two dates |
| \`calendar_check\` | Check calendar properties |
| \`add_business_days\` | Add/subtract business days |
| \`parse_natural\` | Parse natural language dates |
| \`create_transfer\` | Create transfer payload |

---

## Configuration

Edit \`whenny.config.ts\` in the project root to change shared settings, such as your workweek and relative labels.

See module-specific configuration sections above for details.

---

*Generated by [create-whenny](https://whenny.dev/docs).*
`

  return content
}

/**
 * Write the documentation file
 */
export async function writeDocsFile(targetPath: string, modules: string[]): Promise<void> {
  const modulePath = path.relative(process.cwd(), targetPath).split(path.sep).join('/')
  const content = generateDocsContent(modules).replaceAll("'@/lib/whenny'", () =>
    JSON.stringify('./' + path.posix.join(modulePath, 'index.js')))
  const docsPath = path.join(path.dirname(targetPath), 'Whenny-Dates-Agents.md')
  await fs.writeFile(docsPath, content)
}

/**
 * Get currently installed modules from index.ts
 */
export async function getInstalledModules(whennyPath: string): Promise<string[]> {
  const indexPath = path.join(whennyPath, 'index.ts')

  if (!await fs.pathExists(indexPath)) {
    return ['core']
  }

  const content = await fs.readFile(indexPath, 'utf-8')
  const exportMatches = content.match(/export \* from '\.\/(\w+)\.js'/g)

  if (!exportMatches) {
    return ['core']
  }

  return exportMatches.map(e => {
    const match = e.match(/from '\.\/(\w+)\.js'/)
    return match ? match[1] : ''
  }).filter(Boolean)
}
