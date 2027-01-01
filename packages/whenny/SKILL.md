---
name: whenny
description: Work with immutable TypeScript dates in Whenny. Format timestamps, convert time zones, and use React hooks. In the 2.0 preview, apply calendar rules to deadlines, schedules, billing, and labels.
triggers:
  - formatting dates
  - displaying timestamps
  - relative time
  - countdown timer
  - timezone handling
  - date comparison
  - calendar operations
  - business hours
  - recurring schedules
  - billing dates
  - "how do I format a date"
  - "time ago"
  - "countdown"
---

# Whenny: dates that think like your app

Whenny is a TypeScript date library in the spirit of Moment.js. Chain operations without mutating the original date. The core has no runtime dependencies.

Check the project's imports and installed version with `npm ls whenny whenny-react`. The published release is **1.0.8**. Only use the **2.0 preview** APIs below if the project has the preview source. The published package does not export `whenny/server`.

## Schedule a reminder with 1.0.8

Install the core with `npm install whenny`. Convert an instant to the viewer's time zone before displaying it.

```typescript
import { whenny } from 'whenny'

const event = whenny('2027-03-16T19:00:00Z').inZone('America/New_York')
const reminder = event.subtract(30, 'minutes')

reminder.clock // "2:30 PM"
event.clock    // "3:00 PM"
event.md       // "Mar 16, 2027"
```

- Pick `.xs`, `.sm`, `.md`, `.lg`, or `.xl` for progressively longer dates. Use `.format('ddd [at] h:mm A')` for custom text.
- Use `.relative()` for elapsed time or `.smart({ for: 'America/New_York' })` for a contextual label. Pass the viewer's zone on the server.
- Use `createTransfer(instant, { timezone })` and `fromTransfer(payload)` to send the original zone alongside a UTC timestamp.
- For an app-wide theme, import `slack` from `whenny/themes` and call `configure(slack)` from `whenny` once at startup.

## Share calendar rules across a request (2.0 preview)

A ticket arrives one hour before closing. The office is closed the next day. Calculate a three-hour deadline and display it with the same calendar.

```typescript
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
due.smart() // "Reply by Thu at 11:00 AM"
```

Omit `now` to capture the current instant once per request. Use `whenny.withConfig()` for a live clock with isolated settings. Don't change global configuration per request.

- Query a local day with `support.today().range().prisma()` or `.params()`. Include the start and exclude the end.
- Find the next run with `support.every('business day').at('9am').next()`. Your job runner executes the work.
- Compute renewals from the original signup date with `signup.nextBillingDate({ asOf })` so February doesn't move later renewals.
- Use `due.smartPayload()` for a label and its refresh time, or `support.smartFeed(dates)` for a list.

## React and editable templates

Install `whenny-react` for live labels and countdowns. Call hooks inside a component or custom hook.

```tsx
import { useRelativeTime } from 'whenny-react'

export function PostedAt({ iso }: { iso: string }) {
  const label = useRelativeTime(iso)
  return <time dateTime={iso}>{label}</time>
}
```

Use `useCountdown(deadline)` for a timer and check `isExpired`. If the project uses editable templates from `create-whenny`, inspect the local exports first. The CLI copies a subset of the library. Use `npx create-whenny list` to see available modules.
