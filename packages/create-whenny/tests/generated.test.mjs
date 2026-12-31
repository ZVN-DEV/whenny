import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'

const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc')
const cli = resolve('dist/index.js')

function generate(t, dir, ...args) {
  const cwd = mkdtempSync(resolve('.consumer-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  function run(...args) {
    return execFileSync(process.execPath, args, { cwd, encoding: 'utf8', stdio: 'pipe' })
  }
  run(cli, 'init', '--path', dir, ...args)
  return {
    add: (...names) => run(cli, 'add', ...names),
    config: join(cwd, 'whenny.config.ts'),
    compile: async () => {
      try {
        run(tsc, '--strict', '--declaration', '--target', 'ES2022', '--module', 'NodeNext',
          '--skipLibCheck', '--outDir', 'out', 'whenny.config.ts', dir + '/index.ts')
      } catch (error) {
        throw new Error(error.stdout || error.message)
      }
      return import(pathToFileURL(join(cwd, 'out', dir, 'index.js')).href)
    },
  }
}

test('full install compiles and respects reference dates and wall clocks', async t => {
  const { whenny, smart, relative, dayBounds, createTransfer, fromTransfer, offset } =
    await generate(t, 'src/lib/whenny', '--full').compile()
  const ny = 'America/New_York'
  const date = '2027-01-01T02:30:00Z'
  const relativeTo = { from: '2027-01-01T06:30:00Z', for: ny }
  assert.equal(offset(ny, date), -300)
  assert.equal(whenny.utc('2027-01-01 01:30').hour, 1)
  assert.equal(whenny.utc(date).time(), '2:30 AM')
  assert.equal(whenny(date).inZone(ny).year, 2026)
  assert.equal(whenny(date).inZone(ny).sortable, '2026-12-31')
  assert.equal(whenny(date).inZone(ny).xl, 'Thursday, December 31st, 2026')
  assert.equal(whenny('2026-03-07T17:00Z').inZone(ny).add(1, 'day').toISO(), '2026-03-08T16:00:00.000Z')
  assert.equal(whenny('2026-01-31T12:00:00').add(1, 'month').day, 28)
  assert.equal(relative('2026-02-02T06:00Z', { from: '2026-02-01T04:00Z', for: ny }), 'in 2 days')
  assert.equal(smart(date, relativeTo), 'Yesterday at 9:30 PM')
  assert.equal(whenny(date).smart(relativeTo), 'Yesterday at 9:30 PM')
  assert.equal(smart(relativeTo.from, { from: date, for: ny }), 'tomorrow at 1:30 AM')
  assert.equal(smart(300000, { from: 0, for: 'UTC' }), 'in 5 minutes')
  for (const [date, start, hours] of [
    ['2026-03-08T18:00Z', '2026-03-08T05:00:00.000Z', 23],
    ['2026-11-01T18:00Z', '2026-11-01T04:00:00.000Z', 25],
  ]) {
    const bounds = dayBounds({ date, for: ny })
    assert.equal(bounds.start.toISOString(), start)
    assert.equal(+bounds.end - +bounds.start + 1, hours * 3600000)
    assert.deepEqual(fromTransfer(createTransfer(date, { timezone: ny })).dayBoundsInOrigin(), bounds)
  }
})

test('minimal + add preserves the local config and custom workweek', async t => {
  const project = generate(t, 'app/dates', '--minimal')
  writeFileSync(project.config, readFileSync(project.config, 'utf8')
    .replace("weekStartsOn: 'sunday'", "weekStartsOn: 'monday'")
    .replace("'thursday', 'friday'", "'thursday', 'friday', 'saturday'"))
  project.add('calendar')
  const { calendar, nextBusinessDay, addBusinessDays, createConfig, whenny } = await project.compile()
  const friday = new Date(2026, 1, 6, 12)
  const shop = createConfig({ calendar: { businessDays: ['tuesday'] } })
  assert.equal(whenny(friday).format('dddd'), 'Friday')
  assert.equal(nextBusinessDay(friday).getDay(), 6)
  assert.equal(calendar.nextBusinessDay(friday, shop).getDay(), 2)
  const closed = createConfig({ calendar: { holidays: ['2026-02-09'] } })
  assert.equal(calendar.nextBusinessDay(friday, closed).getDay(), 2)
  assert.throws(() => nextBusinessDay(friday, createConfig({ calendar: { businessDays: [] } })))
  assert.throws(() => addBusinessDays(friday, 0.5))
  assert.equal(addBusinessDays(friday, 2).getDay(), 1)
  assert.equal(calendar.previousBusinessDay(friday).getDay(), 4)
  assert.equal(calendar.subtractBusinessDays(friday, 2).getDay(), 3)
  assert.equal(calendar.businessDaysBetween(friday, addBusinessDays(friday, 2)), 3)
  assert.equal(calendar.startOf(friday, 'week').getDay(), 1)
  assert.equal(calendar.endOf(friday, 'week').getDay(), 0)
  assert.equal(whenny(nextBusinessDay(friday)).format('dddd'), 'Saturday')
  assert.equal(friday.getDate(), 6)
})

test('scoped and wrapper zones apply to all calendar operations, including DST', async t => {
  const project = generate(t, 'src/lib/whenny', '--minimal')
  project.add('calendar')
  const { calendar, createConfig, whenny } = await project.compile()
  const zone = 'America/New_York'
  const ny = createConfig({ defaultTimezone: zone, calendar: { weekStartsOn: 'monday' } })
  const spring = '2026-03-08T17:00Z'
  assert.equal(calendar.startOf(spring, 'day', ny).toISOString(), '2026-03-08T05:00:00.000Z')
  assert.equal(calendar.endOf(spring, 'day', ny).toISOString(), '2026-03-09T03:59:59.999Z')
  assert.equal(calendar.startOf(spring, 'week', ny).toISOString(), '2026-03-02T05:00:00.000Z')
  assert.equal(calendar.endOf(spring, 'week', ny).toISOString(), '2026-03-09T03:59:59.999Z')
  assert.equal(calendar.startOf('2026-11-01T11:00Z', 'day', ny).toISOString(), '2026-11-01T04:00:00.000Z')
  assert.equal(calendar.endOf('2026-11-01T11:00Z', 'day', ny).toISOString(), '2026-11-02T04:59:59.999Z')
  const friday = whenny('2026-03-07T01:30Z').inZone(zone)
  assert.equal(calendar.isWeekend(friday), false)
  assert.equal(calendar.isWeekday(friday), true)
  assert.equal(calendar.isWeekend(friday.toDate(), ny), false)
  assert.equal(calendar.isWeekend(friday, createConfig({ defaultTimezone: 'UTC' })), true)
  assert.equal(calendar.isSameDay(friday, '2026-03-06T15:00Z'), true)
  assert.equal(calendar.startOf(friday, 'day').toISOString(), '2026-03-06T05:00:00.000Z')
  assert.equal(friday.startOf('day').toISO(), '2026-03-06T05:00:00.000Z')
  assert.equal(friday.endOf('day').toISO(), '2026-03-07T04:59:59.999Z')
  assert.equal(friday.inZone('local').zone, Intl.DateTimeFormat().resolvedOptions().timeZone)
  assert.equal(calendar.add(friday, 2, 'days').toISOString(), '2026-03-09T00:30:00.000Z')
  const open = ['monday']
  const rules = createConfig({ calendar: { businessDays: open } })
  open.push('sunday')
  assert.deepEqual(rules.calendar.businessDays, ['monday'])
  rules.smart.buckets[0].show = 'local'
  assert.equal(createConfig({}).smart.buckets[0].show, 'just now')
})

test('configured default timezone is applied to raw calendar inputs', async t => {
  const project = generate(t, 'src/lib/whenny', '--minimal')
  writeFileSync(project.config, readFileSync(project.config, 'utf8')
    .replace("defaultTimezone: 'local'", "defaultTimezone: 'America/New_York'"))
  project.add('calendar')
  const { calendar, whenny } = await project.compile()
  const friday = '2026-03-07T01:30:00Z'
  assert.equal(whenny(friday).sortable, '2026-03-06')
  assert.equal(calendar.isWeekend(friday), false)
  assert.equal(calendar.startOf(friday, 'day').toISOString(), '2026-03-06T05:00:00.000Z')
})
