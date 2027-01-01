// Exercise the archives a user installs, not the workspace symlinks.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const require = createRequire(import.meta.url)
const names = ['whenny', 'whenny-react', 'create-whenny']
const release = process.argv.includes('--release')
const packages = names.map(name => require(`../packages/${name}/package.json`))
if (release) {
  for (const { name, version } of packages) {
    assert.equal(process.env.GITHUB_REF_NAME, `v${version}`, `Release tag must match ${name}@${version}`)
  }
}

const consumer = `
import assert from 'node:assert/strict'
import { whenny, calendar, type Whenny } from 'whenny'
import { createConfig } from 'whenny/config'
import { parse } from 'whenny/natural'
import { slack, themes } from 'whenny/themes'
import { context, every, timeRange, mergeRanges, smartPayload, type TimeRange } from 'whenny/server'
import { useCountdown } from 'whenny-react'

const friday: Whenny = whenny(new Date(2026, 1, 6, 12))
const shop = createConfig({ calendar: { businessDays: ['saturday'] } })
assert.equal(whenny(calendar.nextBusinessDay(friday, shop)).sortable, '2026-02-07')
assert.equal(friday.add(1, 'week').sortable, '2026-02-13')
assert.equal(friday.sortable, '2026-02-06')
assert.equal(parse('tomorrow', { from: friday.toDate() })?.getDate(), 7)
assert.equal(typeof slack.relative.minutesAgo, 'function')
assert.equal(themes.slack, slack)
assert.equal(typeof useCountdown, 'function')

const storefront = whenny.withConfig({
  defaultTimezone: 'America/New_York',
  calendar: {
    businessDays: ['tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    holidays: ['2026-02-07'],
  },
  smart: { futureBuckets: [
    { when: c => !c.isBusinessDay, show: c => 'Closed ' + c.format('ddd') },
    { within: 900, show: '[Starting soon]' },
    { older: true, show: 'ddd, MMM D' },
  ] },
})
const order = storefront('2026-02-06T17:00:00Z')
assert.equal(order.nextBusinessDay().xl, 'Tuesday, February 10th, 2026')
assert.equal(order.add(1, 'day').smart({ from: order }), 'Closed Sat')
assert.equal(order.clock, '12:00 PM')
const start = whenny.inZone('America/New_York', '2026-03-07T12:00')
const end = start.add(1, 'day')
assert.equal(end.diff(start, 'hours'), 23)
assert.equal(end.diff(start, 'days'), 1)
assert.equal(start.isBetween(start, end, 'day', '[)'), true)
assert.equal(start.endOf('quarter').sortable, '2026-03-31')
assert.equal(start.daysInMonth(), 31)
assert.equal(start.format('[Q]Q YYYY'), 'Q1 2026')

const request = context({
  timezone: 'America/New_York', now: '2026-03-06T16:00',
  holidays: ['2026-03-09'],
  hours: { open: '09:00', close: '17:00' },
})
const query: TimeRange = request('2026-03-08').range()
assert.equal(query.durationMs, 23 * 3600000)
assert.equal(query.prisma().lt.toISOString(), '2026-03-09T04:00:00.000Z')
assert.equal(request.now().addBusinessHours(3).log, '2026-03-10 11:00:00')
assert.equal(request.smartFeed([request.now().subtract(318, 'seconds'), request.now()]).maxAge, 42)
const span = request.now().until(request.now().add(4, 'days'))
const busy = [request.now().until(request.now().add(20, 'minutes'))]
assert.deepEqual(request.slots(span, 30, { busy, limit: 3 }).map(slot => request(slot.start).log),
  ['2026-03-06 16:30:00', '2026-03-10 09:00:00', '2026-03-10 09:30:00'])
assert.equal(request.every('business day').at('9am').next().getTime(), request.now().nextOpening().valueOf())
assert.equal(every('second Tuesday', { from: 0, timezone: 'UTC' }).next().toISOString(), '1970-01-13T00:00:00.000Z')
assert.equal(mergeRanges([timeRange(0, 5), timeRange(5, 10)]).length, 1)
assert.equal(whenny.context({ timezone: 'UTC', now: 0 }).now().smartPayload().refreshIn, 60)
assert.equal(smartPayload(0, { from: 318001, for: 'UTC' }).refreshIn, 42)
assert.equal(whenny.utc('2027-01-31').prorate(9900, '2027-02-14'), 4950)
assert.equal(whenny.today('UTC').range().durationMs, 86400000)
`

const dir = mkdtempSync(join(root, '.pack-check-'))
try {
  const archives = packages.map(({ name }) => {
    const output = execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', dir], {
      cwd: join(root, 'packages', name), encoding: 'utf8',
    })
    const [archive] = JSON.parse(output)
    assert.equal(archive.name, name)
    return join(dir, archive.filename)
  })
  const run = (cmd, args) => execFileSync(cmd, args, { cwd: dir, stdio: 'inherit' })
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ private: true }))
  const peers = ['react', '@types/react', '@types/node', 'react-day-picker', 'date-fns'].map(name =>
    `${name}@${require(`${name}/package.json`).version}`
  )
  run('npm', ['install', '--prefix', dir, '--no-audit', '--no-fund', '--ignore-scripts',
    '--prefer-offline', '--no-package-lock', ...peers, ...archives])

  for (const { name, version } of packages) {
    const path = join(dir, 'node_modules', name)
    assert(lstatSync(path).isDirectory(), `Expected a packed installation of ${name}, not a workspace link`)
    const installed = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8'))
    assert.equal(installed.version, version)
    if (name === 'whenny') {
      assert.deepEqual(Object.keys(installed.dependencies ?? {}), [], 'Core must have no runtime dependencies')
      assert.match(readFileSync(join(path, 'SERVER.md'), 'utf8'), /whenny\/server/)
      assert.match(readFileSync(join(path, 'MIGRATION.md'), 'utf8'), /Whenny 1\.x to 2\.0/)
    }
  }
  // Check the copyable examples against the installed declarations without
  // executing documentation. Each block is a separate consumer module.
  const examples = []
  for (const name of ['whenny', 'whenny-react']) {
    const readme = readFileSync(join(dir, 'node_modules', name, 'README.md'), 'utf8')
    const blocks = [...readme.matchAll(/^```(tsx?|typescript)\r?\n([\s\S]*?)^```\s*$/gm)]
    assert(blocks.length, `No TypeScript examples found in ${name}/README.md`)
    for (const [index, [, language, code]] of blocks.entries()) {
      const file = `${name}-example-${index + 1}.${language === 'tsx' ? 'tsx' : 'ts'}`
      writeFileSync(join(dir, file), code)
      examples.push(file)
    }
  }
  for (const extension of ['mts', 'cts']) writeFileSync(join(dir, 'consumer.' + extension), consumer)
  run(process.execPath, [require.resolve('typescript/bin/tsc'), '--strict', '--module', 'NodeNext',
    '--target', 'ES2020', '--types', 'node', '--jsx', 'react-jsx',
    'consumer.mts', 'consumer.cts', ...examples])
  console.log(`Type-checked ${examples.length} examples from the packed READMEs.`)
  run(process.execPath, ['consumer.mjs'])
  run(process.execPath, ['consumer.cjs'])
  const cli = join(dir, 'node_modules', '.bin', 'create-whenny')
  const cliOutput = flag => execFileSync(cli, [flag], { cwd: dir, encoding: 'utf8' }).trim()
  assert.match(cliOutput('--help'), /init/)
  assert.equal(cliOutput('--version'), require('../packages/create-whenny/package.json').version)
  // A hoisted workspace dependency could hide an accidental external import.
  const { importedFiles } = require('typescript').preProcessFile(readFileSync(cli, 'utf8'), true, true)
  assert(!importedFiles.some(file => /^whenny(\/|$)/.test(file.fileName)), 'CLI must bundle Whenny')
  execFileSync(process.execPath, ['--test', join(root, 'packages/create-whenny/tests/mcp.test.mjs')], {
    cwd: dir, stdio: 'inherit', env: { ...process.env, WHENNY_TEST_CLI: cli },
  })

  if (release) {
    const output = join(root, '.release')
    mkdirSync(output)
    archives.forEach((archive, i) => renameSync(archive, join(output, names[i] + '.tgz')))
  }
  console.log('Packed consumers passed for ESM, CommonJS, TypeScript, React exports, CLI and MCP.')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
