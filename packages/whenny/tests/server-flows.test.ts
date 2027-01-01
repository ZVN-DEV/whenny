import { describe, expect, it } from 'vitest'
import { whenny, timeRange } from '../src'

const zone = 'America/New_York'
const options = {
  timezone: zone,
  now: '2026-03-06T21:00:00Z',
  hours: { open: '09:00', close: '17:00' },
  calendar: { holidays: ['2026-03-09'] },
}

describe('server workflows', () => {
  it('lets a feed use one timer and a conservative shared cache lifetime', () => {
    const w = whenny.context({ timezone: 'UTC', now: 318001 })
    const feed = w.smartFeed([0, 300000, '1999-01-01'])
    expect(feed.items.map(item => item.display)).toEqual(['5 minutes ago', 'just now', 'Jan 1, 1999'])
    expect(feed.asOf).toBe(new Date(318001).toISOString())
    expect(feed.refreshAt).toBe(new Date(360000).toISOString())
    expect(feed.maxAge).toBe(41)
    expect(w.smartFeed([])).toMatchObject({ items: [], refreshAt: null, maxAge: null })
  })

  it('converts local booking, busy and billing inputs in the tenant zone', () => {
    const w = whenny.context(options)
    const day = { start: '2026-03-06T09:00', end: '2026-03-06T12:00' }
    const busy = [{ start: '2026-03-06T09:00', end: '2026-03-06T10:00' }]
    expect(w.slots(day, 60, { busy }).map(slot => w(slot.start).hour)).toEqual([10, 11])
    const feb = w('2026-01-31').billingPeriod({ asOf: '2026-02-28' })
    expect(w(feb.start).sortable).toBe('2026-02-28')
    expect(w(feb.end).sortable).toBe('2026-03-31')
    expect(w('2026-01-31').prorate(2800, '2026-02-14')).toBe(1400)
  })

  it('distinguishes a transfer origin from a viewer on the previous date', () => {
    const payload = whenny.inZone('Asia/Tokyo', '2026-02-10T10:00').transfer()
    const w = whenny.context({ timezone: zone, now: payload.iso })
    const viewer = w.fromTransfer(payload)
    expect(viewer.sortable).toBe('2026-02-09')
    expect(viewer.transfer()).toEqual(payload)
    expect(viewer.smart()).toBe('just now')
    expect(viewer.dayBoundsInOrigin().start.toISOString()).toBe('2026-02-09T15:00:00.000Z')
  })

  it('can reproduce an SLA and the next scheduled notification for the same tenant', () => {
    const w = whenny.context(options)
    const ticket = w.now()
    const deadline = ticket.addBusinessHours(3)
    expect(deadline.log).toBe('2026-03-10 11:00:00')
    expect(deadline.subtractBusinessHours(3).iso()).toBe(ticket.iso())
    expect(ticket.businessHoursUntil(deadline)).toBe(3)
    expect(ticket.isOpen()).toBe(true)
    expect(ticket.nextOpening().log).toBe('2026-03-10 09:00:00')
    expect(ticket.nextClosing().hour).toBe(17)
    expect(w.every('business day').at('9am').next()).toEqual(ticket.nextOpening().toDate())
    expect(w.parse('next business day at 9am')?.iso()).toBe(ticket.nextOpening().iso())
  })

  it('offers only free slots during open hours and excludes holidays', () => {
    const w = whenny.context(options)
    const busy = [timeRange('2026-03-06T21:00Z', '2026-03-06T21:20Z')]
    const interval = w.now().until(w.now().add(4, 'days'))
    const matches = w.slots(interval, 30, { busy, limit: 3 })
    expect(matches.map(slot => w(slot.start).log)).toEqual([
      '2026-03-06 16:30:00', '2026-03-10 09:00:00', '2026-03-10 09:30:00',
    ])
  })

  it('chains billing from the original anchor and reports a half-open range', () => {
    const anchor = whenny.utc('2027-01-31')
    expect(anchor.nextBillingDate().sortable).toBe('2027-02-28')
    expect(anchor.nextBillingDate({ asOf: '2027-02-28' }).sortable).toBe('2027-03-31')
    expect(anchor.billingPeriod().end).toEqual(new Date('2027-02-28'))
    expect(anchor.prorate(9900, '2027-02-14')).toBe(4950)
    expect(anchor.range('month').end).toEqual(new Date('2027-02-01'))
  })
})
