# whenny-react

Show a countdown on a booking page, update a comment’s age, or display a meeting in the viewer’s time zone. Whenny gives you immutable TypeScript dates with Moment.js-style chaining. These hooks keep your React UI in sync.

## Install

Use React 18 or later. The hooks depend on `whenny`, so you only need to install `whenny-react` unless you also import the core library directly.

```sh
npm install whenny-react
```

Use the examples in client components. For timestamps that cross time zones, pass an ISO string with an explicit offset, such as `2027-03-14T16:00:00Z`.

## Keep a timestamp current

`useRelativeTime` refreshes once a minute by default. Pass `smart: true` to switch from “5 minutes ago” to a clock time or a calendar date as the comment ages.

```tsx
import { useRelativeTime } from 'whenny-react'

export function CommentTime({ postedAt }: { postedAt: string }) {
  const label = useRelativeTime(postedAt, {
    smart: true,
    timezone: 'America/New_York',
    placeholder: postedAt,
  })

  return <time dateTime={postedAt}>{label}</time>
}
```

The server and the first client render show the placeholder. Set `updateInterval` in milliseconds to change how often the label refreshes.

## Count down to a deadline

`useCountdown` updates every second by default. Check `isMounted` before showing the countdown so the initial zero doesn’t look like an expired booking.

```tsx
import { useCountdown } from 'whenny-react'

export function BookingHold({ expiresAt }: { expiresAt: string }) {
  const { isMounted, isExpired, formatted } = useCountdown(expiresAt)

  if (!isMounted) return null
  return <span>{isExpired ? 'Hold expired' : `Held for ${formatted}`}</span>
}
```

## Format a date without changing it

`useDateFormatter` returns a function. Call it with a timestamp, then use the resulting Whenny date to format both ends of a meeting.

```tsx
import { useDateFormatter } from 'whenny-react'

export function Meeting({ startsAt }: { startsAt: string }) {
  const format = useDateFormatter()
  const start = format(startsAt).utc()
  const end = start.add(45, 'minutes')

  return <span>{start.clock} to {end.clock} UTC</span>
}
```

## Share a time zone across components

`TimezoneProvider` keeps the selected zone in React context. Read it with `useTimezone` and pass it to `.inZone()` to display the same instant in another city.

```tsx
import { TimezoneProvider, useDateFormatter, useTimezone } from 'whenny-react'

export function Schedule() {
  return (
    <TimezoneProvider initialTimezone="America/New_York" persist={false}>
      <MeetingTime />
    </TimezoneProvider>
  )
}

function MeetingTime() {
  const { timezone, setTimezone } = useTimezone()
  const format = useDateFormatter()
  const start = format('2027-03-14T16:00:00Z').inZone(timezone)

  return (
    <label>
      {start.md} at {start.clock}{' '}
      <select value={timezone} onChange={e => setTimezone(e.target.value)}>
        <option value="America/New_York">New York</option>
        <option value="Europe/London">London</option>
      </select>
    </label>
  )
}
```

By default, the provider checks local storage before using `initialTimezone`. This example disables persistence so the server and browser start in the same zone.

## Set booking rules in a date picker

`useShadcnCalendar` supplies date rules and labels. Your component owns the selection. This example uses the optional `react-day-picker` package. You can also pass these props to a shadcn/ui Calendar that wraps DayPicker.

```tsx
import { useState } from 'react'
import { DayPicker } from 'react-day-picker'
import { useShadcnCalendar } from 'whenny-react'

export function BookingDate() {
  const [selected, setSelected] = useState<Date>()
  const { formatSelected, isDisabled } = useShadcnCalendar({
    disableWeekends: true,
    disablePast: true,
  })

  return (
    <>
      <DayPicker
        mode="single"
        selected={selected}
        onSelect={setSelected}
        disabled={isDisabled}
      />
      <p>{selected ? formatSelected(selected) : 'Choose a date'}</p>
    </>
  )
}
```

[Whenny documentation](https://whenny.dev/docs) · [Live examples](https://whenny.dev/demo) · [MIT license](https://github.com/ZVN-DEV/whenny/blob/main/LICENSE)
