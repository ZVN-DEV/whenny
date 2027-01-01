import { describe, expect, it } from 'vitest'
import { sunlight } from '../app/components/bay/sunlight'

describe('the coastal daylight cycle', () => {
  it('puts the same instant on different sides of the horizon', () => {
    const time = new Date('2027-01-01T17:00Z')
    expect(sunlight(time, 'America/New_York').altitude).toBeGreaterThan(25)
    expect(sunlight(time, 'Asia/Tokyo').altitude).toBeLessThan(-45)
  })

  it('tracks polar day and polar night even at local midnight and noon', () => {
    const zone = 'Arctic/Longyearbyen'
    expect(sunlight(new Date('2027-06-21T23:00Z'), zone).altitude).toBeGreaterThan(0)
    expect(sunlight(new Date('2027-12-21T11:00Z'), zone).altitude).toBeLessThan(0)
  })

  it('does not skip an hour of sky when the clocks change', () => {
    const before = sunlight(new Date('2027-03-14T06:59Z'), 'America/New_York')
    const after = sunlight(new Date('2027-03-14T07:00Z'), 'America/New_York')
    expect(Math.abs(after.altitude - before.altitude)).toBeLessThan(.26)
  })
})
