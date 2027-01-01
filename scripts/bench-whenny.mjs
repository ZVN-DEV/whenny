// Run with TZ=UTC after building. Optionally pass an older dist/index.cjs path.
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { performance } from 'node:perf_hooks'

const require = createRequire(import.meta.url)
const { whenny, calendar, dayBounds, offset } = require(process.argv[2] ? resolve(process.argv[2]) : 'whenny')
const zone = 'America/New_York'
const dates = Array.from({ length: 256 }, (_, i) => Date.UTC(2026, 0, 5, 12, i * 19))
const fixed = whenny(dates[0]).inZone(zone)
const now = Date.now()
const cases = [
  ['local md', 5000, t => whenny(t).md],
  ['zoned xl', 5000, t => whenny(t).inZone(zone).xl],
  ['same instance log', 10000, () => fixed.log],
  ['offset', 3000, t => offset(zone, t)],
  ['day bounds', 1500, t => dayBounds({date: t, for: zone}).start.valueOf()],
  ['smart recent', 5000, () => whenny(now - 300000).smart({ from: now, for: zone })],
  ['+1000 business days', 160, t => calendar.addBusinessDays(t, 1000).getTime()],
]
if (typeof whenny.context === 'function') {
  const w = whenny.context({ timezone: zone, now })
  const signup = w(dates[0])
  const feed = dates.slice(0, 20).map((_, i) => now - i * 107000)
  const renewals = w.every('last business day of month').at('17:00')
  cases.push(
    ['request context', 1000, t => whenny.context({ timezone: zone, now: t }).now().valueOf()],
    ['day query', 500, t => w(t).range().prisma().lt.getTime()],
    ['3h SLA', 500, t => w(t).addBusinessHours(3).valueOf()],
    ['20 smart labels', 300, () => w.smartFeed(feed).maxAge],
    ['12 monthly cutoffs', 100, () => renewals.next(12)[11].getTime()],
    ['billing (10y later)', 500, () => signup.nextBillingDate({ asOf: '2036-01-06T12:00Z' }).valueOf()],
  )
}
console.log(process.version, Intl.DateTimeFormat().resolvedOptions().timeZone, 'median ns/op, 7 samples')
for (const [name, n, fn] of cases) {
  let checksum = 0
  const run = () => {
    const start = performance.now()
    for (let i = 0; i < n; i++) {
      const out = fn(dates[i % dates.length])
      checksum += typeof out === 'string' ? out.length : out % 10000
    }
    return (performance.now() - start) * 1e6 / n
  }
  run()
  const ns = Array.from({ length: 7 }, run).sort((a, b) => a - b)[3]
  console.log(name, Math.round(ns), 'check:', checksum)
}
