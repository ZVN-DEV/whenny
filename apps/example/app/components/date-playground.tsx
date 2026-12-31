'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Terminal } from 'lucide-react'
import { whenny } from 'whenny'
import { Sky } from './sky'
import { CopyButton } from './copy'

const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const cities = ['America/New_York', 'Europe/London', 'Asia/Tokyo']

function Binding() {
  return (
    <div className="binding" aria-hidden="true">
      <span><i /><i /><i /><i /></span>
      <span><i /><i /><i /><i /></span>
    </div>
  )
}

function SizeSlider({ index, choose }: { index: number; choose: (index: number) => void }) {
  return (
    <div className="sizer">
      <div className="rail">
        <div className="groove" aria-hidden="true">
          {sizes.map(size => <i key={size} />)}
          <span style={{ left: index * 25 + '%' }} />
        </div>
        <input
          type="range" aria-label="Date size" aria-valuetext={sizes[index]}
          min={0} max={4} step={1} value={index}
          onChange={event => choose(event.target.valueAsNumber)}
        />
      </div>
      <div className="labels">
        {sizes.map((size, i) => (
          <button
            key={size}
            aria-pressed={i === index}
            onClick={() => choose(i)}
          >
            .{size}
          </button>
        ))}
      </div>
    </div>
  )
}

function Clock({ time, zone, selected, choose }: {
  time: number
  zone: string
  selected: boolean
  choose: () => void
}) {
  const local = whenny(time).inZone(zone)
  const minutes = Number(local.format('mm'))
  const hour = Number(local.format('h')) * 30 + minutes / 2
  return (
    <button className="clock" aria-pressed={selected} onClick={choose}>
      <svg viewBox="0 0 160 160" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <circle cx="80" cy="83" r="75" fill="currentColor" />
        <circle cx="80" cy="78" r="75" fill="var(--rim)" />
        <circle cx="80" cy="78" r="64" fill="var(--paper)" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M80 21v6" transform={'rotate(' + i * 30 + ' 80 78)'} />
        ))}
        <path d="M80 78V45" strokeWidth="7" transform={'rotate(' + hour + ' 80 78)'} />
        <path d="M80 78V33" strokeWidth="4" transform={'rotate(' + minutes * 6 + ' 80 78)'} />
        <circle cx="80" cy="78" r="5" fill="var(--sun)" />
      </svg>
      <strong>{zone.split('/')[1].replace('_', ' ')}</strong>
      <span>{local.format('ddd')}, {local.clock}</span>
    </button>
  )
}

export function DatePlayground({ initialTime }: { initialTime: number }) {
  const [now, setNow] = useState<number>()
  const [offset, setOffset] = useState(0)
  const [index, setIndex] = useState(2)
  const [city, setCity] = useState(cities[1])
  const size = sizes[index]
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const sync = () => {
      clearTimeout(timer)
      const current = Date.now()
      setNow(current)
      timer = setTimeout(sync, 60000 - current % 60000)
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  const date = now === undefined ? whenny(initialTime).inZone('UTC') : whenny(now).add(offset, 'day')
  const code = 'whenny(date).' + size
  const formatted = date[size]
  const weekdayEnd = formatted.indexOf(' ') + 1

  return (
    <>
      <section className="day">
        <div className="intro">
          <h1>One date, five sizes.</h1>
          <p>A zero-dependency date library for TypeScript.</p>
        </div>
        <Sky />
        <div className="meadow" aria-hidden="true" />
        <div className="calendar">
          <Binding />
          <div className="day-picker">
            <button aria-label="Previous day" onClick={() => setOffset(n => n - 1)}><ChevronLeft /></button>
            {offset === 0 ? <span>Today</span> : <button onClick={() => setOffset(0)}>Back to today</button>}
            <button aria-label="Next day" onClick={() => setOffset(n => n + 1)}><ChevronRight /></button>
          </div>
          <div className="date-area" aria-live="polite" aria-atomic="true">
            <time key={date.sortable + size} dateTime={date.sortable} className={'size-' + size}>
              {size === 'xl' ? <><span>{formatted.slice(0, weekdayEnd)}</span>{formatted.slice(weekdayEnd)}</> : formatted}
            </time>
          </div>
          <CopyButton text={code} className="snippet">
            <code>whenny(date)<b>.{size}</b></code>
          </CopyButton>
          <SizeSlider index={index} choose={setIndex} />
        </div>
        <div className="day-actions">
          <CopyButton text="npm install whenny" className="command">
            <Terminal aria-hidden="true" size={18} />
            <code>npm install whenny</code>
          </CopyButton>
          <Link href="/docs" data-lf="cta.docs" className="text-link">Read the docs <ArrowRight /></Link>
        </div>
      </section>
      <section className="world">
        <div className="wrap">
          <h2>One moment, three cities.</h2>
          <p>Pick a clock to see how to show the same instant in a different time zone.</p>
          <div className="clocks" role="group" aria-label="Time zone">
            {cities.map(zone => (
              <Clock key={zone} zone={zone} time={date.valueOf()} selected={city === zone} choose={() => setCity(zone)} />
            ))}
          </div>
          <CopyButton className="snippet" text={`whenny(date).inZone('${city}').clock`}>
            <code><span>whenny(date)</span>.inZone(<b>'{city}'</b>).clock</code>
          </CopyButton>
          <Link href="/server" className="text-link">See how timestamps travel <ArrowUpRight /></Link>
        </div>
      </section>
      <section className="context">
        <div className="wrap">
          <div>
            <h2>How long ago?</h2>
            <p>Move a date through time. See how Whenny describes it in a feed, a timestamp or a file name.</p>
            <Link href="/demo" data-lf="cta.demo" className="text-link">Explore all examples <ArrowUpRight /></Link>
          </div>
          <TimeExamples now={now} />
        </div>
      </section>
    </>
  )
}

const steps = [
  [1, 'month'], [1, 'day'], [5, 'minutes'], [0, 'minutes'],
] as const

function TimeExamples({ now }: { now?: number }) {
  const [step, setStep] = useState(2)
  const [amount, unit] = steps[step]
  const date = now && whenny(now).subtract(amount, unit)
  return (
    <div className="examples">
      <div role="group" aria-label="Time ago">
        {steps.map(([n, period], i) => (
          <button key={period + n} aria-pressed={step === i} onClick={() => setStep(i)}>
            {n ? n + ' ' + period : 'Now'}
          </button>
        ))}
      </div>
      <dl aria-live="polite">
        <div><dt>.smart()</dt><dd>{date && date.smart({ from: now })}</dd></div>
        <div><dt>.relative()</dt><dd>{date && date.relative({ from: now })}</dd></div>
        <div><dt>.sortable</dt><dd>{date && date.sortable}</dd></div>
      </dl>
    </div>
  )
}
