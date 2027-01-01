'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { whenny, duration } from 'whenny'
import { CopyButton } from './copy'

const w = whenny.context({
  timezone: 'America/New_York',
  now: '2027-01-31T12:00',
  holidays: ['2027-02-15'],
})
const signup = w.now()
const feb = signup.nextBillingDate()
const march = signup.nextBillingDate({ asOf: feb })
const ticket = w('2027-02-12T16:00')
const cutoff = w(w.every('last business day').at('5pm').next())
const spring = w('2027-03-14')

const setup = `import { context } from 'whenny/server'

const w = context({
  timezone: 'America/New_York',
  now: '2027-01-31T12:00',
  holidays: ['2027-02-15'],
})`

const stories = [
  {
    name: 'Billing',
    title: 'Let February be the exception.',
    body: 'A customer signs up on January 31. February’s bill falls on the 28th. Whenny keeps the signup date, so March goes back to the 31st.',
    code: `const signup = w.now()
const feb = signup.nextBillingDate()
const march = signup.nextBillingDate({
  asOf: feb,
})

console.log([feb.sm, march.sm].join(' → '))`,
    result: [feb.sm, march.sm].join(' → '),
  },
  {
    name: 'Deadlines',
    title: 'Pause the clock at closing time.',
    body: 'Support has three hours to reply. A ticket comes in with one hour left in the shift. The other two start when the team returns after a holiday weekend.',
    code: `const ticket = w('2027-02-12T16:00')
const due = ticket.addBusinessHours(3)

console.log(due.datetime())`,
    result: ticket.addBusinessHours(3).datetime(),
  },
  {
    name: 'Schedules',
    title: 'Close the books on the last working day.',
    body: 'February ends on a Sunday. Whenny finds the last business day at five in New York, ready for your scheduler.',
    code: `const report = w.every('last business day')
  .at('5pm')
  .next()

console.log(w(report).datetime())`,
    result: cutoff.datetime(),
  },
  {
    name: 'Time zones',
    title: 'Query a day, not 24 hours.',
    body: 'When New York springs forward, a 24-hour query picks up an hour of tomorrow’s orders. Use the two local midnights as your boundaries.',
    code: `const day = w('2027-03-14').range()
const filter = day.prisma()

const length = duration(day.durationMs / 1000)
console.log(length.long())`,
    result: duration(spring.range().durationMs / 1000).long(),
    extra: "import { duration } from 'whenny'\n",
  },
]

export function CalendarStories() {
  const [current, choose] = useState(0)
  const story = stories[current]
  const source = (story.extra ?? '') + setup + '\n\n' + story.code
  return (
    <section id="preview" className="stories" aria-label="Whenny 2.0 preview">
      <div className="story-choices" role="group" aria-label="Choose an example">
        {stories.map(({ name }, index) => (
          <button key={name} aria-pressed={index === current} onClick={() => choose(index)}>{name}</button>
        ))}
      </div>
      <div className="story-content">
        <div>
          <h2>{story.title}</h2>
          <p>{story.body}</p>
          <Link href="/server">Try the 2.0 server tools <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </div>
        <div className="story-source">
          <div className="source-caption">
            <span>Whenny 2.0 preview (not on npm yet)</span>
            <CopyButton text={source} />
          </div>
          <pre tabIndex={0}><code>{source.split(/('[^'\n]*'|\b(?:const|import|from)\b)/).map((part, i) =>
            i % 2 ? <span key={i} className={part.startsWith("'") ? 'literal' : 'keyword'}>{part}</span> : part
          )}</code></pre>
          <output>{story.result}</output>
        </div>
      </div>
    </section>
  )
}
