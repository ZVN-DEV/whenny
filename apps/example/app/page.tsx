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
          <p>Whenny brings Moment.js-style chaining to immutable TypeScript dates. In 2.0, one calendar drives bookings, billing, and deadlines.</p>
          <div className="start">
            <Link href="#preview" data-lf="cta.preview">Preview 2.0 <ArrowRight size={19} aria-hidden="true" /></Link>
            <CopyButton text="npm i whenny@1" className="install-command">
              <code>npm i whenny@1</code>
            </CopyButton>
          </div>
        </div>
      </section>

      <CalendarStories />
      <SmartLabels />

      <section className="lesson sizes">
        <h2>Today comes in five sizes.</h2>
        <p>Use <code>.xs</code> in a table and <code>.xl</code> on an invitation. Change the format in one place and every date in that size follows.</p>
        <Today initialTime={initialTime} />
      </section>

      <section className="lesson install">
        <h2>Use Whenny today.</h2>
        <p>The npm package has no runtime dependencies. Add <code>whenny-react</code> for live timestamps or copy editable modules with <code>create-whenny</code>. The 2.0 server tools are still in preview.</p>
        <div className="install-links">
          <Link href="/docs" data-lf="cta.docs">Installation guide <ArrowUpRight aria-hidden="true" /></Link>
          <Link href="/demo" data-lf="cta.demo">See all examples <ArrowUpRight aria-hidden="true" /></Link>
        </div>
      </section>
    </main>
  )
}
