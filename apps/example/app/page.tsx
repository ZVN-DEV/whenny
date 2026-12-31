import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { whenny } from 'whenny'
import { CopyButton } from './components/copy'
import { Today } from './components/date-playground'
import './home.css'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  const midnight = whenny('2027-01-01T00:00:00Z')
  const zones = ['America/New_York', 'Europe/London', 'Asia/Tokyo']

  return (
    <main className="home">
      <section className="cover">
        <div className="composition">
          <h1>Today comes in five sizes.</h1>
          <Today initialTime={Date.now()} />
        </div>
        <div className="footnote">
          <p>Whenny formats dates in TypeScript.<br />Pick a size instead of writing a format string.</p>
          <CopyButton text="npm install whenny" className="install-command">
            <code>npm install whenny</code>
          </CopyButton>
        </div>
      </section>

      <section className="more">
        <h2>Is it next year yet?</h2>
        <p>It’s midnight in London. New York is still counting down.</p>
        <p className="sample">Sample input: <code>{midnight.iso()}</code></p>
        {zones.map(zone => {
          const local = midnight.inZone(zone)
          return (
            <div key={zone}>
              <h3>{zone.split('/')[1].replace('_', ' ')}</h3>
              <code>whenny(date).inZone('{zone}').md</code>
              <time dateTime={local.sortable}>{local.md}</time>
            </div>
          )
        })}
        <Link href="/demo" data-lf="cta.demo">More examples <ArrowUpRight /></Link>
      </section>
      <section className="install">
        <h2>Prefer the source?</h2>
        <p>Use the CLI to copy just the date functions you need into your project.</p>
        <CopyButton text="npx create-whenny init" className="install-command">
          <code>npx create-whenny init</code>
        </CopyButton>
        <Link href="/docs" data-lf="cta.docs">Installation guide <ArrowUpRight /></Link>
      </section>
    </main>
  )
}
