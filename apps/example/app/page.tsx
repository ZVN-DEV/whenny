import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { whenny } from 'whenny'
import { CopyButton } from './components/copy'
import { Today } from './components/date-playground'
import { Workweek } from './components/workweek'
import { SmartLabels } from './components/smart-labels'
import './home.css'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  const signup = whenny('2027-01-31T12:00:00')
  const renewal = signup.add(1, 'month')
  const reminder = renewal.subtract(3, 'days')
  const trial = [
    ["const renewal = signup.add(1, 'month')", renewal.md],
    ["const reminder = renewal.subtract(3, 'days')", reminder.md],
  ]
  const midnight = whenny('2027-01-01T00:00:00Z')

  return (
    <main className="home">
      <section className="cover">
        <Workweek />
        <div className="footnote">
          <p>Whenny is a spiritual successor to Moment.js.<br />
            Your rules, baked into immutable TypeScript dates.</p>
          <CopyButton text="npm install whenny" className="install-command">
            <code>npm install whenny</code>
          </CopyButton>
        </div>
      </section>

      <section className="lesson">
        <h2>Keep the chain. Skip the clone.</h2>
        <p>Start a trial on the last day of January. Bill a month later and send a reminder three days before that. Each operation returns a new date.</p>
        <div className="calls">
          <code>const signup = whenny('2027-01-31T12:00:00')</code>
          {trial.map(([code, value]) => (
            <div key={code}><code>{code}</code><span>{value}</span></div>
          ))}
          <div><code>signup.md</code><span>{signup.md}</span></div>
        </div>
        <CopyButton className="copy-example" text={`import { whenny } from 'whenny'\n\nconst signup = whenny('2027-01-31T12:00:00')\n${trial.map(([code]) => code).join('\n')}\n\nsignup.md`}>
          Copy example
        </CopyButton>
      </section>

      <SmartLabels />

      <section className="lesson">
        <h2>Is it next year yet?</h2>
        <p>It’s midnight in London. New York is still counting down. One timestamp, two local dates.</p>
        <div className="calls">
          <code>const date = new Date('{midnight.iso()}')</code>
          {['America/New_York', 'Europe/London'].map(zone => {
            const local = midnight.inZone(zone)
            return (
              <div key={zone}>
                <code>whenny(date).inZone('{zone}').md</code>
                <time dateTime={local.sortable}>{local.md}</time>
              </div>
            )
          })}
        </div>
        <Link href="/server">Query a day when the clocks change <ArrowUpRight /></Link>
      </section>

      <section className="lesson sizes">
        <h2>Today comes in five sizes.</h2>
        <p>Set your formats once. Use the short one in a table and the long one on an invitation.</p>
        <Today initialTime={Date.now()} />
      </section>

      <section className="lesson install">
        <h2>Start with Whenny.</h2>
        <p>The core has no runtime dependencies. Add <code>whenny-react</code> for live countdowns and relative time, or use the CLI to copy individual modules into your project.</p>
        <div className="install-links">
          <Link href="/docs" data-lf="cta.docs">Installation guide <ArrowUpRight /></Link>
          <Link href="/demo" data-lf="cta.demo">See all examples <ArrowUpRight /></Link>
        </div>
      </section>
    </main>
  )
}
