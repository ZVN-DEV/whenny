'use client'

import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { calendar, createConfig, whenny, type DayOfWeek } from 'whenny'
import { CopyButton } from './copy'
import { DateType } from './date-type'
import './workweek.css'

// A sample Monday at local noon keeps this example independent of the server zone.
const monday = whenny(new Date(2026, 1, 2, 12))
const week = Array.from({ length: 7 }, (_, index) => {
  const date = monday.add(index, 'day')
  return {
    date,
    name: date.format('dddd'),
    short: date.format('ddd'),
    id: date.format('dddd').toLowerCase() as DayOfWeek,
  }
})

export function Workweek() {
  const [start, setStart] = useState(2)
  const [working, setWorking] = useState(() => week.map(({ date }) => calendar.isBusinessDay(date)))
  const day = week[start]
  const businessDays = week.filter((_, i) => working[i]).map(item => item.id)
  const rules = createConfig({ calendar: { businessDays } })
  const next = whenny(calendar.nextBusinessDay(day.date, rules))
  const expression = `calendar.nextBusinessDay(${day.id}, rules)`
  const example = `import { calendar, createConfig, whenny } from 'whenny'

// Sample week
const ${day.id} = new Date('${day.date.sortable}T12:00:00')
const rules = createConfig({
  calendar: {
    businessDays: [
${businessDays.map(name => "      '" + name + "',").join('\n')}
    ],
  },
})

const next = ${expression}
whenny(next).format('dddd') // "${next.format('dddd')}"`

  return (
    <div className="workweek">
      <p className="week-question">
        Orders placed on{' '}
        <span className="day-select">
          {day.name} <ChevronDown size={21} aria-hidden="true" />
          <select aria-label="Order day" value={start} onChange={event => setStart(Number(event.target.value))}>
            {week.map(({ name }, i) => <option key={name} value={i}>{name}</option>)}
          </select>
        </span>{' '}ship on
      </p>
      <div aria-live="polite" aria-atomic="true">
        <DateType date={next} size="weekday" />
      </div>
      <fieldset>
        <legend>Which days does the shop ship?</legend>
        <div className="workdays">
          {week.map(({ id, name, short }, i) => (
            <label key={id}>
              <input
                type="checkbox"
                aria-label={name}
                checked={working[i]}
                disabled={working[i] && businessDays.length === 1}
                onChange={() => setWorking(days => days.map((open, j) => i === j ? !open : open))}
              />
              <Check aria-hidden="true" />
              {short}
            </label>
          ))}
        </div>
      </fieldset>
      <details className="rule-code">
        <summary><code>{expression}</code><ChevronDown size={16} aria-hidden="true" /></summary>
        <div className="rule-source">
          <CopyButton text={example} />
          <pre tabIndex={0}><code>{example}</code></pre>
        </div>
      </details>
    </div>
  )
}
