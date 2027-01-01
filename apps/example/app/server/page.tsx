import { whenny, createTransfer, fromTransfer, duration } from 'whenny'
import { context } from 'whenny/server'
import { CopyButton } from '../components/copy'
import { pageMetadata } from '../page-metadata'
import './server.css'

export const metadata = pageMetadata(
  '/server',
  'Server tools in the Whenny 2.0 preview',
  'Choose a time zone and see how Whenny calculates a local day, a support deadline, an open appointment and the next time a label needs to change.',
)

export const dynamic = 'force-dynamic'

const zones = [
  ['America/New_York', 'New York'],
  ['Europe/London', 'London'],
  ['Asia/Tokyo', 'Tokyo'],
  ['Asia/Kathmandu', 'Kathmandu'],
  ['Australia/Lord_Howe', 'Lord Howe Island'],
]
const samples = ['2026-03-08', '2026-11-01', '2026-03-06', '2026-10-04', '2027-01-31']
type Params = Record<string, string | string[] | undefined>

export default function ServerPage({ searchParams }: { searchParams: Params }) {
  const [timezone, city] = zones.find(([zone]) => zone === searchParams.zone) ?? zones[0]
  const day = samples.find(value => value === searchParams.day) ?? samples[0]
  const now = day + 'T16:00'
  const w = context({ timezone, now })
  const dayRange = w.today().range()
  const { gte, lt } = dayRange.prisma()
  const startOffset = w(gte).offsetString
  const endOffset = w(lt).offsetString
  const ticket = w.now()
  const deadline = ticket.addBusinessHours(3)
  const label = ticket.subtract(318, 'seconds').smartPayload()
  const firstSlot = w.slots(ticket.until(ticket.add(7, 'days')), 30, { limit: 1 })[0]
  const cutoff = w.every('last business day of month').at('5pm').next()
  const snippet = `import { context } from 'whenny/server'

const w = context({
  timezone: '${timezone}',
  now: '${now}', // sample request
})

const { gte, lt } = w.today().range().prisma()
// WHERE created_at >= $1 AND created_at < $2
// Parameters: [gte, lt]`

  const serverNow = new Date()

  // Show the selected sample as the same instant in three other calendars.
  const payload = createTransfer(ticket.toDate(), { timezone })
  const received = fromTransfer(payload)
  const viewers = zones.filter(([key]) => key !== timezone).slice(0, 3)

  return (
    <main className="inner server min-h-screen">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <section className="day-query">
          <h1>How long is a day?</h1>
          <p>Try the Whenny 2.0 preview. Pick a date and time zone to see which orders belong in that day’s report.</p>
          <form action="/server" method="get">
            <label>Sample date
              <select name="day" defaultValue={day}>
                {samples.map(sample => <option key={sample} value={sample}>{whenny.utc(sample).md}</option>)}
              </select>
            </label>
            <label>Time zone
              <select name="zone" defaultValue={timezone}>
                {zones.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
            </label>
            <button type="submit">Calculate</button>
          </form>
          <p className="day-length">{duration(dayRange.durationMs / 1000).long()}</p>
          <p>{w.today().md} in {city}. {startOffset === endOffset
            ? `Both midnights fall at UTC${startOffset}.`
            : `The clocks shift from UTC${startOffset} to UTC${endOffset} between local midnights.`}</p>
          <dl>
            <div><dt>From, inclusive</dt><dd>{gte.toISOString()}</dd></div>
            <div><dt>Until, exclusive</dt><dd>{lt.toISOString()}</dd></div>
          </dl>
          <CodeExample title="Query a local day with the 2.0 preview">{snippet}</CodeExample>

          <h2>Set a deadline in working hours</h2>
          <p>A ticket arrives at {ticket.clock} in {city}. Support has three working hours to reply. The team works weekdays from 9 to 5. The next appointment and monthly cutoff follow the same schedule.</p>
          <dl>
            <div><dt>Reply by</dt><dd>{deadline.datetime()}</dd></div>
            <div><dt>First 30-minute appointment</dt><dd>{w(firstSlot.start).datetime()}</dd></div>
            <div><dt>Next month-end report</dt><dd>{w(cutoff).datetime()}</dd></div>
          </dl>
          <CodeExample title="Using the same request clock">{`const ticket = w.now()
ticket.addBusinessHours(3)
w.slots(ticket.until(ticket.add(7, 'days')), 30, { limit: 1 })
w.every('last business day of month').at('5pm').next()`}</CodeExample>

          <h2>Refresh a label when it changes</h2>
          <p>A comment posted {duration(318).long()} before this request reads “{label.display}”.{' '}
            {label.refreshIn !== null && `Refresh it in ${duration(label.refreshIn).long()}.`}</p>
          <CodeExample title="w.now().subtract(318, 'seconds').smartPayload()">
            {JSON.stringify(label, null, 2)}
          </CodeExample>
        </section>

        <h2>One ticket, three time zones</h2>
        <p className="my-4">
          The ticket arrived at {ticket.clock} in {city}. Store its UTC timestamp alongside
          the original time zone so teammates can see when it arrived in their own calendars.
          The transfer helpers also work in Whenny 1.x.
        </p>
        <div className="server-time">
          <p>Ticket received in UTC</p>
          <p className="server-instant">{received.toISO()}</p>
        </div>
        {viewers.map(([zone, name]) => (
          <div className="flow-step" key={zone}>
            <span>{name}</span>
            <time dateTime={received.toISO()}>{whenny(received.date).inZone(zone).format('ddd, MMM D [at] h:mm A')}</time>
          </div>
        ))}
        <CodeExample title="Keep the original zone when sending a date">{`import { createTransfer, fromTransfer, whenny } from 'whenny'

const payload = createTransfer('${ticket.iso()}', {
  timezone: '${timezone}',
})

// Send the payload as JSON. On the receiving end:
const { date, originZone } = fromTransfer(payload)
whenny(date).inZone(originZone).clock // ${ticket.clock}
whenny(date).inZone('${viewers[0][0]}').clock // ${ticket.inZone(viewers[0][0]).clock}`}</CodeExample>
        <p className="mt-8">
          Whenny rendered these examples on the server at {whenny(serverNow).utc().clock} UTC.
          The calculations use the sample date you selected.
        </p>
      </div>
    </main>
  )
}

function CodeExample({ title, children }: { title: string; children: string }) {
  return (
    <div className="doc-code">
      <div className="pl-4 flex justify-between items-center border-b border-slate-200">
        <span className="text-sm font-medium">{title}</span>
        <CopyButton className="copy-code" text={children} />
      </div>
      <pre tabIndex={0} className="p-4 overflow-x-auto text-sm leading-relaxed">
        <code className="whitespace-pre font-mono">{children}</code>
      </pre>
    </div>
  )
}
