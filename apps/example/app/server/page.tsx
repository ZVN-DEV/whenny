import { whenny, createTransfer, fromTransfer, duration } from 'whenny'
import { context } from 'whenny/server'
import { CopyButton } from '../components/copy'
import './server.css'

export const metadata = {
  title: 'Server-side dates, queries and scheduling',
  description: 'Run the same day through different time zones. See UTC query boundaries, working hours, recurrence and refresh times.',
  alternates: { canonical: '/server' },
}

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
  const window = w.today().range()
  const { gte, lt } = window.prisma()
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

  // Simulate receiving different timestamps from browsers around the world
  // In a real app, these would come from API requests with Transfer Protocol payloads
  const browserTimestamps = [
    {
      label: 'User in New York',
      // Simulating: User clicked "Submit" at 2:30 PM local time
      transfer: createTransfer(new Date(serverNow.getTime() - 30000), { timezone: 'America/New_York' }),
      action: 'Submitted form',
    },
    {
      label: 'User in London',
      // Simulating: User clicked "Submit" at 7:30 PM local time
      transfer: createTransfer(new Date(serverNow.getTime() - 45000), { timezone: 'Europe/London' }),
      action: 'Updated profile',
    },
    {
      label: 'User in Tokyo',
      // Simulating: User clicked "Submit" at 4:30 AM local time (next day)
      transfer: createTransfer(new Date(serverNow.getTime() - 15000), { timezone: 'Asia/Tokyo' }),
      action: 'Created post',
    },
  ]

  // Process each transfer to show how server handles it
  const processedEvents = browserTimestamps.map(event => {
    const received = fromTransfer(event.transfer)
    return {
      ...event,
      received,
      utcTime: whenny(received.date).iso(),
      serverRelative: whenny(received.date).relative(),
      displayInOrigin: whenny(received.date).inZone(received.originZone).format('{time} {timezone}'),
    }
  })

  return (
    <main className="inner server min-h-screen">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <section className="day-query">
          <h1>How long is a day?</h1>
          <p>Pick a local date and time zone. Whenny calculates the UTC window your database needs for that day.</p>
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
          <p className="day-length">{duration(window.durationMs / 1000).long()}</p>
          <p>{w.today().md} in {city}. {startOffset === endOffset
            ? `Both midnights fall at UTC${startOffset}.`
            : `The clocks shift from UTC${startOffset} to UTC${endOffset} between local midnights.`}</p>
          <dl>
            <div><dt>From, inclusive</dt><dd>{gte.toISOString()}</dd></div>
            <div><dt>Until, exclusive</dt><dd>{lt.toISOString()}</dd></div>
          </dl>
          <CodeExample title="Next release: query a local day">{snippet}</CodeExample>

          <h2>When is a reply due?</h2>
          <p>A sample ticket arrives at {ticket.clock} in {city}. Support works Monday through Friday, 9 to 5. The three-hour clock stops when the office closes.</p>
          <dl>
            <div><dt>Reply by</dt><dd>{deadline.datetime()}</dd></div>
            <div><dt>First 30-minute appointment</dt><dd>{w(firstSlot.start).datetime()}</dd></div>
            <div><dt>Last working day at 5pm</dt><dd>{w(cutoff).datetime()}</dd></div>
          </dl>
          <CodeExample title="Using the same request clock">{`const ticket = w.now()
ticket.addBusinessHours(3)
w.slots(ticket.until(ticket.add(7, 'days')), 30, { limit: 1 })
w.every('last business day of month').at('5pm').next()`}</CodeExample>

          <h2>When should the label change?</h2>
          <p>A comment posted {duration(318).long()} before this request reads “{label.display}”.{' '}
            {label.refreshIn !== null && `Refresh it in ${duration(label.refreshIn).long()}.`}</p>
          <CodeExample title="w.now().subtract(318, 'seconds').smartPayload()">
            {JSON.stringify(label, null, 2)}
          </CodeExample>
        </section>

        <h2 className="mb-4">Send an instant with its time zone</h2>
        {/* The Universal Truth */}
        <div className="mb-12">
          <div className="server-time">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-sm text-slate-400 font-mono">Server time at request (UTC)</span>
            </div>
            <p className="server-instant">{whenny(serverNow).iso()}</p>
            <p className="text-slate-400 text-sm">
              This timestamp is in UTC. Keep the original time zone alongside it.
            </p>
          </div>
        </div>

        {/* The Flow */}
        <div className="mb-12">
          <h2 className="text-lg font-medium text-slate-900 mb-4">The Transfer Protocol Flow (sample)</h2>
          <div className="flow">
            <div className="flow-step">
              <div className="font-medium">1. Browser</div>
              <p className="text-sm text-slate-700">
                User in New York clicks "Submit" at <strong>2:30 PM EST</strong>
              </p>
            </div>
            <div className="flow-step">
              <div className="font-medium">2. Transfer</div>
              <p className="text-sm text-slate-700">
                Whenny creates payload with UTC timestamp + timezone context
              </p>
            </div>
            <div className="flow-step">
              <div className="font-medium">3. Server</div>
              <p className="text-sm text-slate-700">
                Receives <strong>7:30 PM UTC</strong> and knows the New York time zone
              </p>
            </div>
          </div>
        </div>

        {/* Live Events */}
        <div className="mb-12">
          <h2 className="text-lg font-medium text-slate-900 mb-4">Simulated Events from Different Timezones</h2>
          <p className="text-slate-600 text-sm mb-6">
            These are simulated browser timestamps that arrived at the server. Each shows the same moment in time, displayed correctly for its origin timezone.
          </p>

          <div className="space-y-4">
            {processedEvents.map((event, i) => (
              <div key={i} className="event">
                <div className="py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-slate-900">{event.label}</h3>
                      <p className="text-sm text-slate-500">{event.action}</p>
                    </div>
                    <span className="text-sm text-slate-500">{event.serverRelative}</span>
                  </div>
                </div>
                <div className="pb-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500 mb-1">UTC (stored)</p>
                      <p className="font-mono text-slate-900 text-xs">{event.utcTime}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 mb-1">Origin timezone</p>
                      <p className="font-mono text-slate-900">{event.received.originZone}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 mb-1">Display (local to user)</p>
                      <p className="font-mono text-slate-900">{event.displayInOrigin}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Code Example */}
        <div className="mb-12">
          <h2 className="text-lg font-medium text-slate-900 mb-4">How It Works</h2>

          <div className="space-y-6">
            <CodeExample title="Browser: Send timestamp with context">
{`// When user clicks "Submit"
const payload = createTransfer(new Date(), {
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
})

// Result: { iso: "2024-01-15T19:30:00.000Z", originZone: "America/New_York", originOffset: -300 }

fetch('/api/events', {
  method: 'POST',
  body: JSON.stringify({ timestamp: payload })
})`}
            </CodeExample>

            <CodeExample title="Server: Receive and understand">
{`// API receives the transfer payload
const received = fromTransfer(body.timestamp)

received.date          // JavaScript Date (UTC)
received.originZone    // "America/New_York"
received.originOffset  // -300 (minutes)

// Store in database
await db.events.create({
  datetime: received.date,        // Always store UTC
  originZone: received.originZone // Remember where it came from
})`}
            </CodeExample>

            <CodeExample title="Display: Show correctly anywhere">
{`// Show to the original user (New York)
whenny(event.datetime).inZone(event.originZone).format('{time}')
// "2:30 PM"

// Show to a user in Tokyo
whenny(event.datetime).inZone('Asia/Tokyo').format('{time}')
// "4:30 AM"

// Show to a user in London
whenny(event.datetime).inZone('Europe/London').format('{time}')
// "7:30 PM"

// All showing the same moment in time, correctly localized.`}
            </CodeExample>
          </div>
        </div>

        {/* Key Insight */}
        <div className="my-12">
          <h3 className="font-medium text-blue-900 mb-2">Key Insight</h3>
          <p className="text-blue-800 text-sm">
            When a user in New York clicks a button at 2:30 PM their time, and a user in Tokyo clicks a button at 4:30 AM their time (the next day), they might be clicking at <em>the exact same moment</em>. UTC is how you know that. The timezone context tells you how to display it back to each user correctly.
          </p>
        </div>

        {/* Footer */}
        <div className="pt-8 border-t border-slate-200 text-center">
          <p className="text-slate-500 text-sm mb-4">
            This page was server-rendered. All formatting happened before the HTML was sent.
          </p>
        </div>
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
