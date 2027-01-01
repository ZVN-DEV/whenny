'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { whenny, duration, calendar, compare } from 'whenny'
import { Workweek } from '../components/workweek'
import { DatePlayground } from '../components/date-playground'
import { useRelativeTime, useCountdown } from 'whenny-react'

export default function DemoPage() {
  // The examples use the browser's local zone and a live countdown.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <main className="inner demo min-h-screen py-12 px-5">
      <div className="max-w-5xl mx-auto">
        <div className="mb-12">
          <h1>Whenny examples</h1>
          <p className="text-lg mt-4">Change a shop’s shipping days, try different labels for the same date or watch a countdown. For booking slots and query boundaries, <Link href="/server" className="underline">try the Whenny 2.0 server preview</Link>.</p>
        </div>
        {mounted ? <Examples /> : <p role="status">Loading local time…</p>}
      </div>
    </main>
  )
}

function Examples() {
  // Memoize example dates to prevent flickering on re-renders
  const dates = useMemo(() => {
    const now = new Date()
    return {
      now,
      fiveMinutesAgo: new Date(now.getTime() - 5 * 60 * 1000),
      oneHourAgo: new Date(now.getTime() - 60 * 60 * 1000),
      yesterday: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      lastWeek: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      nextWeek: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      nextMonth: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      nextYear: new Date(now.getFullYear() + 1, 0, 1),
    }
  }, [])

  const { now, fiveMinutesAgo, oneHourAgo, yesterday, lastWeek, nextWeek, nextMonth, nextYear } = dates

  // Auto-updating relative time
  const autoUpdatingTime = useRelativeTime(fiveMinutesAgo)

  // Countdown to next year
  const countdown = useCountdown(nextYear)

  return (
    <div className="space-y-16">
      <DatePlayground date={whenny(now)} />
      <Section title="Ship on your own schedule" description="Choose when an order comes in and which days the shop ships. Whenny finds the next shipping day.">
        <Workweek />
      </Section>
      {/* Smart Formatting */}
      <Section title="Smart timestamps" description="The same call can show minutes, a weekday or a full date. These examples use your browser’s time zone.">
        <div className="example-rows">
          <ExampleRow
            label="Just now"
            code="whenny(now).smart()"
            result={whenny(now).smart()}
          />
          <ExampleRow
            label="5 minutes ago"
            code="whenny(fiveMinutesAgo).smart()"
            result={whenny(fiveMinutesAgo).smart()}
          />
          <ExampleRow
            label="1 hour ago"
            code="whenny(oneHourAgo).smart()"
            result={whenny(oneHourAgo).smart()}
          />
          <ExampleRow
            label="Yesterday"
            code="whenny(yesterday).smart()"
            result={whenny(yesterday).smart()}
          />
          <ExampleRow
            label="Last week"
            code="whenny(lastWeek).smart()"
            result={whenny(lastWeek).smart()}
          />
          <ExampleRow
            label="Next week"
            code="whenny(nextWeek).smart()"
            result={whenny(nextWeek).smart()}
          />
        </div>
      </Section>

      {/* Relative Time */}
      <Section title="Relative Time" description="Human-readable time distances, with an auto-updating React hook.">
        <div className="example-rows">
          <ExampleRow
            label="Past (5 min ago)"
            code="whenny(fiveMinutesAgo).relative()"
            result={whenny(fiveMinutesAgo).relative()}
          />
          <ExampleRow
            label="Past (yesterday)"
            code="whenny(yesterday).relative()"
            result={whenny(yesterday).relative()}
          />
          <ExampleRow
            label="Future (next week)"
            code="whenny(nextWeek).relative()"
            result={whenny(nextWeek).relative()}
          />
          <ExampleRow
            label="Future (next month)"
            code="whenny(nextMonth).relative()"
            result={whenny(nextMonth).relative()}
          />
        </div>
        <div className="hook-example">
          <code>useRelativeTime(fiveMinutesAgo)</code>
          <p>{autoUpdatingTime}</p>
          <span>This React hook updates the time at the interval you choose.</span>
        </div>
      </Section>

      {/* Formatting */}
      <Section title="Format presets" description="Display the same instant on a calendar, in a message or in a log.">
        <div className="example-rows">
          <ExampleRow
            label="Short"
            code="whenny(now).short()"
            result={whenny(now).short()}
          />
          <ExampleRow
            label="Long"
            code="whenny(now).long()"
            result={whenny(now).long()}
          />
          <ExampleRow
            label="Time"
            code="whenny(now).time()"
            result={whenny(now).time()}
          />
          <ExampleRow
            label="DateTime"
            code="whenny(now).datetime()"
            result={whenny(now).datetime()}
          />
          <ExampleRow
            label="ISO"
            code="whenny(now).iso()"
            result={whenny(now).iso()}
          />
        </div>
      </Section>

      {/* Datewind Styles */}
      <Section title="Five sizes for one date" description="Set the five sizes in your config. Change them once and every date follows.">
        <div className="example-rows">
          <ExampleRow
            label=".xs"
            code="whenny(now).xs"
            result={whenny(now).xs}
          />
          <ExampleRow
            label=".sm"
            code="whenny(now).sm"
            result={whenny(now).sm}
          />
          <ExampleRow
            label=".md"
            code="whenny(now).md"
            result={whenny(now).md}
          />
          <ExampleRow
            label=".lg"
            code="whenny(now).lg"
            result={whenny(now).lg}
          />
          <ExampleRow
            label=".xl"
            code="whenny(now).xl"
            result={whenny(now).xl}
          />
        </div>
        <div className="example-rows">
          <ExampleRow
            label=".clock"
            code="whenny(now).clock"
            result={whenny(now).clock}
          />
          <ExampleRow
            label=".sortable"
            code="whenny(now).sortable"
            result={whenny(now).sortable}
          />
          <ExampleRow
            label=".log"
            code="whenny(now).log"
            result={whenny(now).log}
          />
        </div>
        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm font-medium text-blue-800 mb-2">Configure your own styles:</p>
          <pre className="text-xs text-blue-700 bg-blue-100 p-3 rounded overflow-x-auto">
{`import { configure } from 'whenny'

configure({
  styles: {
    xs: 'D/M',
    sm: 'D MMM',
    md: 'D MMM YYYY',
  },
})`}
          </pre>
        </div>
      </Section>

      {/* Custom Patterns */}
      <Section title="Custom Patterns" description="Moment.js-style patterns when you need full control.">
        <div className="example-rows">
          <ExampleRow
            label="ISO Date"
            code="whenny(now).format('YYYY-MM-DD')"
            result={whenny(now).format('YYYY-MM-DD')}
          />
          <ExampleRow
            label="Full Date"
            code="whenny(now).format('dddd, MMMM Do')"
            result={whenny(now).format('dddd, MMMM Do')}
          />
          <ExampleRow
            label="Time"
            code="whenny(now).format('h:mm A')"
            result={whenny(now).format('h:mm A')}
          />
          <ExampleRow
            label="With Text"
            code="whenny(now).format('[Today is] dddd')"
            result={whenny(now).format('[Today is] dddd')}
          />
        </div>
        <div className="mt-4 p-4 bg-slate-100 rounded-lg">
          <p className="text-sm font-medium text-slate-700 mb-2">Pattern tokens:</p>
          <code className="text-xs text-slate-600">
            YYYY YY MMMM MMM MM M dddd ddd DD D Do HH H hh h mm ss A a Z [escaped]
          </code>
        </div>
      </Section>

      {/* Comparison */}
      <Section title="Date Comparison" description="Compare two dates and get human-readable descriptions of the difference.">
        <div className="example-rows">
          <ExampleRow
            label="Smart comparison"
            code="compare(yesterday, now).smart()"
            result={compare(yesterday, now).smart()}
          />
          <ExampleRow
            label="Days difference"
            code="compare(yesterday, now).days()"
            result={`${compare(yesterday, now).days()} days`}
          />
          <ExampleRow
            label="Hours difference"
            code="compare(yesterday, now).hours()"
            result={`${compare(yesterday, now).hours()} hours`}
          />
          <ExampleRow
            label="Days between"
            code="compare(lastWeek, nextWeek).days()"
            result={`${compare(lastWeek, nextWeek).days()} days`}
          />
        </div>
      </Section>

      {/* Duration */}
      <Section title="Duration Formatting" description="Format time durations (in seconds) in various styles.">
        <div className="example-rows">
          <ExampleRow
            label="Long"
            code="duration(3661).long()"
            result={duration(3661).long()}
          />
          <ExampleRow
            label="Compact"
            code="duration(3661).compact()"
            result={duration(3661).compact()}
          />
          <ExampleRow
            label="Clock"
            code="duration(3661).clock()"
            result={duration(3661).clock()}
          />
          <ExampleRow
            label="Human"
            code="duration(7200).human()"
            result={duration(7200).human()}
          />
        </div>
        <div className="example-rows">
          <ExampleRow
            label="45 seconds"
            code="duration(45).long()"
            result={duration(45).long()}
          />
          <ExampleRow
            label="2 hours"
            code="duration(7200).human()"
            result={duration(7200).human()}
          />
          <ExampleRow
            label="1 day"
            code="duration(86400).human()"
            result={duration(86400).human()}
          />
        </div>
      </Section>

      {/* Countdown */}
      <Section title="Countdown Timer" description="Live countdown to a future date using the useCountdown hook.">
        <div className="countdown">
          <p className="mb-4">Countdown to New Year {whenny(nextYear).format('YYYY')}</p>
          <div className="flex flex-wrap gap-4 mb-4">
            <CountdownUnit value={countdown.days} label="Days" />
            <CountdownUnit value={countdown.hours} label="Hours" />
            <CountdownUnit value={countdown.minutes} label="Minutes" />
            <CountdownUnit value={countdown.seconds} label="Seconds" />
          </div>
          <code className="text-sm">
            useCountdown(targetDate) → {`{ days: ${countdown.days}, hours: ${countdown.hours}, minutes: ${countdown.minutes}, seconds: ${countdown.seconds} }`}
          </code>
        </div>
      </Section>

      {/* Calendar Helpers */}
      <Section title="Calendar Helpers" description="Utility functions for common calendar operations.">
        <div className="example-rows">
          <ExampleRow
            label="Is today?"
            code="calendar.isToday(now)"
            result={calendar.isToday(now) ? 'true ✓' : 'false'}
            highlight={calendar.isToday(now)}
          />
          <ExampleRow
            label="Is weekend?"
            code="calendar.isWeekend(now)"
            result={calendar.isWeekend(now) ? 'true ✓' : 'false'}
            highlight={calendar.isWeekend(now)}
          />
          <ExampleRow
            label="Is business day?"
            code="calendar.isBusinessDay(now)"
            result={calendar.isBusinessDay(now) ? 'true ✓' : 'false'}
            highlight={calendar.isBusinessDay(now)}
          />
          <ExampleRow
            label="Is past?"
            code="calendar.isPast(yesterday)"
            result={calendar.isPast(yesterday) ? 'true ✓' : 'false'}
            highlight={calendar.isPast(yesterday)}
          />
          <ExampleRow
            label="Is future?"
            code="calendar.isFuture(nextWeek)"
            result={calendar.isFuture(nextWeek) ? 'true ✓' : 'false'}
            highlight={calendar.isFuture(nextWeek)}
          />
          <ExampleRow
            label="Days until next week"
            code="calendar.daysUntil(nextWeek)"
            result={`${calendar.daysUntil(nextWeek)} days`}
          />
        </div>
        <div className="example-rows">
          <ExampleRow
            label="Start of month"
            code="calendar.startOf(now, 'month')"
            result={whenny(calendar.startOf(now, 'month')).format('{monthFull} {day}, {year}')}
          />
          <ExampleRow
            label="End of month"
            code="calendar.endOf(now, 'month')"
            result={whenny(calendar.endOf(now, 'month')).format('{monthFull} {day}, {year}')}
          />
        </div>
      </Section>

      {/* Installation */}
      <Section title="Use Whenny in your project" description="The commands below use the published 1.x packages. This page runs the 2.0 preview.">
        <div className="demo-install">
          <div>
            <h3 className="font-semibold text-slate-900 mb-2">Core library and React hooks</h3>
            <p className="text-sm text-slate-500 mb-4">
              Omit whenny-react if you only need the date library.
            </p>
            <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg text-sm overflow-x-auto">
              <code>npm install whenny whenny-react</code>
            </pre>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 mb-2">CLI templates</h3>
            <p className="text-sm text-slate-500 mb-4">
              Copy editable modules into your project. The templates cover a subset of the npm API.
            </p>
            <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg text-sm overflow-x-auto">
              <code>{`npx create-whenny init --minimal
npx create-whenny add relative smart calendar`}</code>
            </pre>
          </div>
        </div>
      </Section>
    </div>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="demo-section">
      <h2 className="text-xl font-semibold text-slate-900 mb-1">{title}</h2>
      <p className="text-slate-500 mb-6 text-sm">{description}</p>
      {children}
    </section>
  )
}

function ExampleRow({
  label,
  code,
  result,
  highlight,
}: {
  label: string
  code: string
  result: string
  highlight?: boolean
}) {
  return (
    <div className="example-row">
      <p>{label}</p>
      <code>{code}</code>
      <output className={highlight ? 'positive' : undefined}>{result}</output>
    </div>
  )
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="countdown-unit">
      <p className="text-4xl font-bold">{value}</p>
      <p className="text-sm">{label}</p>
    </div>
  )
}
