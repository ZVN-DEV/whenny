import { describe, expect, it } from 'vitest'
import { breeze } from '../app/components/bay/breeze'

describe('breeze gestures', () => {
  it('ignores entry, jitter and vertical scrolling', () => {
    const wind = breeze()
    wind.move(5, 50, 0)
    wind.move(11, 54, 8)
    wind.move(25, 180, 20)
    wind.leave()
    wind.move(600, 180, 45)
    expect(wind.sample(50)).toEqual([])
  })

  it('lets one continuous stroke subside without restarting', () => {
    const wind = breeze()
    for (let i = 0; i < 30; i++) {
      wind.move(i * 20, 0, i * 80)
      wind.sample(i * 80)
    }
    expect(wind.sample(2400)).toEqual([])
  })

  it('follows direction, responds to speed, and clears when paused', () => {
    const wind = breeze()
    wind.move(0, 0, 0)
    wind.move(20, 0, 100)
    wind.move(100, 0, 670)
    wind.move(0, 0, 690)
    const [slow, fast] = wind.sample(700)
    expect(slow.direction).toBe(1)
    expect(fast.direction).toBe(-1)
    expect(fast.strength).toBeGreaterThan(slow.strength)
    wind.clear()
    expect(wind.sample(710)).toEqual([])
  })
})
