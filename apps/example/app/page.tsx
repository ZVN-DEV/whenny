import Link from 'next/link'
import { ArrowUpRight, ArrowRight } from 'lucide-react'
import { CopyButton } from './components/copy'
import { Today } from './components/date-playground'
import { SmartLabels } from './components/smart-labels'
import { SunClock } from './components/sun-clock'
import { CalendarStories } from './components/calendar-stories'
import './home.css'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  const initialTime = Date.now()
  return (
    <main className="home">
      <section className="cover">
        <div className="landscape">
          <SunClock initialTime={initialTime} />
        </div>
        <div className="intro">
          <h1>Dates that think<br />like your app.</h1>
          <p>Whenny is a TypeScript date library in the spirit of Moment.js. Bake your workweek, time zone, and formatting rules into every date.</p>
          <div className="start">
            <Link href="/docs" data-lf="cta.docs">Get started <ArrowRight size={19} aria-hidden="true" /></Link>
            <CopyButton text="npm install whenny" className="install-command">
              <code>npm install whenny</code>
            </CopyButton>
          </div>
        </div>
      </section>

      <CalendarStories />
      <SmartLabels />

      <section className="lesson sizes">
        <h2>Today comes in five sizes.</h2>
        <p>Pick a format for a table, a notification, or an invitation. Set it once, then use the same size anywhere in your app.</p>
        <Today initialTime={initialTime} />
      </section>

      <section className="lesson install">
        <h2>Start with Whenny.</h2>
        <p>The core has no runtime dependencies. Add <code>whenny-react</code> for live countdowns and relative time, or use the CLI to copy individual modules into your project.</p>
        <div className="install-links">
          <Link href="/docs" data-lf="cta.docs">Installation guide <ArrowUpRight aria-hidden="true" /></Link>
          <Link href="/demo" data-lf="cta.demo">See all examples <ArrowUpRight aria-hidden="true" /></Link>
        </div>
      </section>
    </main>
  )
}
