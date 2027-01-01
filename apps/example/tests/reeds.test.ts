import { describe, expect, it } from 'vitest'
import { plantReeds, pose } from '../app/components/bay/reeds'

describe.each([1586, 851])('reeds on a %ipx print', width => {
  const plants = plantReeds(width === 851)

  it('keeps the roots anchored and every link the same length in strong crosswinds', () => {
    let largestError = 0
    for (const stem of plants) {
      const points = pose(stem, width, 2.4, [
        { age: .51, direction: 1, strength: 1 },
        { age: .89, direction: -1, strength: .85 },
      ])
      expect(points[0]).toEqual({ x: stem.base, y: 0 })
      stem.segments.forEach(({ x, y }, i) => {
        const dx = points[i + 1].x - points[i].x
        const dy = points[i + 1].y - points[i].y
        largestError = Math.max(largestError, Math.abs(Math.hypot(dx, dy) - Math.hypot(x, y)))
      })
    }
    expect(largestError).toBeLessThan(1e-9)
  })

  it('bends the upwind tufts first, in the direction of the gesture', () => {
    const left = plants.find(p => p.base > 0 && p.height > 95)!
    const right = plants.find(p => p.base > width * .8 && p.height > 90)!
    for (const direction of [-1, 1]) {
      const gust = { age: .34, direction, strength: 1 }
      const [near, far] = direction > 0 ? [left, right] : [right, left]
      const change = (p: typeof left) =>
        pose(p, width, 0, [gust]).at(-1)!.x - pose(p, width, 0, []).at(-1)!.x
      expect(change(near) * direction).toBeGreaterThan(5)
      expect(change(far)).toBe(0)
    }
  })
})
