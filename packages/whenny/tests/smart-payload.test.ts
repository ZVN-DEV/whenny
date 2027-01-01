import { describe, expect, it, vi } from 'vitest'
import { createConfig } from '../src/config'
import { smart, smartPayload } from '../src/smart'
import { technical } from '../src/themes'

describe('smart payloads', () => {
  it('serializes an exact refresh instant and rounded-up seconds', () => {
    const payload = smartPayload(0, { from: 318001, for: 'UTC' })
    expect(JSON.parse(JSON.stringify(payload))).toEqual({
      iso: '1970-01-01T00:00:00.000Z', display: '5 minutes ago',
      refreshIn: 42, refreshAt: '1970-01-01T00:06:00.000Z',
    })
  })

  it.each([
    [0, 0, 60000], [0, 59999, 60000], [0, 60000, 120000],
    [0, 3599999, 3600000], [60000, 0, 1], [59999, 0, 59999],
    [318000, 0, 18001], [3600000, 0, 1],
  ])('finds the first changing millisecond for target %d at %d', (date, from, edge) => {
    const payload = smartPayload(date, { from, for: 'UTC' })
    expect(payload.refreshAt).toBe(new Date(edge).toISOString())
    expect(payload.refreshIn).toBe(Math.ceil((edge - from) / 1000))
    expect(smart(date, { from: edge - 1, for: 'UTC' })).toBe(payload.display)
    expect(smart(date, { from: edge, for: 'UTC' })).not.toBe(payload.display)
  })

  it.each([
    ['2026-03-07T18:00Z', '2026-03-08T05:00Z', '2026-03-09T04:00:00.000Z'],
    ['2026-10-31T17:00Z', '2026-11-01T04:00Z', '2026-11-02T05:00:00.000Z'],
    ['2026-10-31T17:00Z', '2026-10-31T21:00Z', '2026-11-01T04:00:00.000Z'],
    ['2026-01-05T17:00Z', '2026-01-08T05:00Z', '2026-01-12T17:00:00.000Z'],
    ['2026-01-05T17:00Z', '2026-08-23T05:00Z', '2027-01-01T05:00:00.000Z'],
    ['2027-03-05T17:00Z', '2026-08-23T05:00Z', '2027-01-01T05:00:00.000Z'],
    ['2026-08-26T17:00Z', '2026-08-23T05:00Z', '2026-08-25T04:00:00.000Z'],
  ])('handles zoned boundary for %s from %s', (date, from, edge) => {
    const zone = 'America/New_York'
    const payload = smartPayload(date, { from, for: zone })
    expect(payload.refreshAt).toBe(edge)
    expect(payload.refreshIn).toBe((Date.parse(edge) - Date.parse(from)) / 1000)
    expect(smart(date, { from: edge, for: zone })).not.toBe(payload.display)
  })

  it('uses null for static or server-fallback labels', () => {
    const config = createConfig({ server: { warnOnMissingTimezone: false } })
    const stable = { refreshAt: null, refreshIn: null }
    expect(smartPayload(0, { from: 1, config })).toMatchObject({ ...stable, display: new Date(0).toISOString() })
    expect(smartPayload(0, { from: '2026-01-01', for: 'UTC' })).toMatchObject(stable)
    expect(smartPayload(9000, { from: 0, for: 'UTC', config: technical })).toMatchObject(stable)
  })

  it('considers the preceding custom rule that will become eligible', () => {
    const config = createConfig({ defaultTimezone: 'UTC', smart: {
      futureBuckets: [{ within: 90, show: '[soon]' }, { older: true, show: '[later]' }],
    } })
    expect(smartPayload(95000, { from: 0, config })).toMatchObject({
      display: 'later', refreshIn: 6, refreshAt: new Date(5001).toISOString(),
    })
  })

  it('notices yesterday becoming eligible even without a today rule', () => {
    const config = createConfig({ defaultTimezone: 'UTC', smart: {
      buckets: [{ within: 'yesterday', show: '[yesterday]' }, { older: true, show: 'YYYY' }],
    } })
    expect(smartPayload(0, { from: 120000, config }).refreshAt).toBe('1970-01-02T00:00:00.000Z')
  })

  it.each([
    [1, 30], [35, 36], [65, 120], [3615, 7200], [86415, 172800],
    [604810, 1209600], [2592100, 5184000], [31536010, 63072000],
  ])('tracks long-running relative labels after %i seconds', (elapsed, next) => {
    const config = createConfig({ smart: { buckets: [{ older: true, show: 'relative' }] } })
    const payload = smartPayload(0, { from: elapsed * 1000, for: 'UTC', config })
    expect(payload.refreshIn).toBe(next - elapsed)
    expect(payload.refreshAt).toBe(new Date(next * 1000).toISOString())
  })

  it('evaluates user callbacks only once and gives a conservative refresh hint', () => {
    const when = vi.fn(() => false)
    const show = vi.fn(() => 'custom')
    const config = createConfig({ smart: { buckets: [{ when, show: 'YYYY' }, { older: true, show }] } })
    expect(smartPayload(0, { from: 100000, for: 'UTC', config })).toMatchObject({
      display: 'custom', refreshIn: 1, refreshAt: new Date(101000).toISOString(),
    })
    expect(when).toHaveBeenCalledTimes(1)
    expect(show).toHaveBeenCalledTimes(1)
  })
})
