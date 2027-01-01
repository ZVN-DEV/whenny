import type { Gust } from './breeze'
import { fade } from './sunlight'

type Point = { x: number; y: number }
type Stem = { base: number; height: number; fullness: number; segments: Point[] }
type Ctx = CanvasRenderingContext2D

// Root, reach, height, plume weight. Trace the irregular fans in the two
// printed foregrounds; small bare stems between them break up the skyline.
const leftBank = [
  [-27, 52, 124, .55], [-4, 86, 143, .92], [2, 74, 110, .68],
  [14, 51, 66, .28], [27, 38, 58, 0], [52, 70, 79, .25], [61, -14, 54, 0], [71, 62, 112, .94],
  [74, 84, 93, .33], [110, 107, 122, 1], [122, 48, 93, .55],
  [128, 76, 53, 0], [152, 75, 65, .3], [169, 96, 88, .94], [191, 66, 57, .58], [223, 128, 55, .86],
  [251, 58, 42, .49], [288, -12, 38, 0], [315, 30, 87, .27],
  [321, 89, 93, .43], [357, 66, 78, .49], [368, 67, 53, .28],
]
const rightBank = [
  [1346, 37, 55, .24], [1378, -19, 50, 0], [1399, 60, 105, .83],
  [1412, 49, 65, .34], [1434, 98, 115, 1], [1447, 69, 72, .28], [1471, 26, 58, .18],
  [1488, 93, 88, .95], [1510, 71, 61, .54], [1521, 100, 60, .93],
]

const joints = 12

// Lay out each stem once. Store the links between points on a curved spine
// so we can rotate them independently without lengthening the reed.
export function plantReeds(portrait: boolean): Stem[] {
  return [...leftBank, ...rightBank].map(([root, reach, height, fullness]) => {
    const right = root > 1000
    const scale = !portrait ? 1 : right ? .83 : .64
    const base = right ? (portrait ? 851 : 1586) - (1586 - root) * scale : root * scale
    const h = height * (portrait ? .91 : 1)
    const span = reach * scale
    const bow = .84 + .33 * fullness
    let prevX = 0, prevY = 0
    const segments = Array.from({ length: joints }, (_, i) => {
      const u = (i + 1) / joints
      const x = span * (.31 * u + .69 * u * u)
      const y = -h * (u * u + 2 * bow * u * (1 - u))
      const delta = { x: x - prevX, y: y - prevY }
      prevX = x
      prevY = y
      return delta
    })
    return { base, height: h, fullness, segments }
  })
}

function arrival(stem: Stem, width: number, gust: Gust) {
  const x = stem.base / width
  return (gust.direction > 0 ? x : 1 - x) * .75
}

function pressure(age: number) {
  const push = fade(0, .23, age) * (1 - fade(.23, .68, age))
  const recoil = fade(.48, .74, age) * (1 - fade(.74, 1.05, age))
  return push - .22 * recoil
}

export function pose(stem: Stem, width: number, t: number, gusts: Gust[]) {
  const { base, height, segments } = stem
  const points = [{ x: base, y: 0 }]
  const phase = t * 1.34 - base * .017
  const flexibility = Math.min(1, height / 122)
  for (let i = 0; i < joints; i++) {
    const u = (i + .5) / joints
    let force = .057 * Math.sin(phase - u * .58) + .024 * Math.sin(2.4 * t + base - u)
    for (const gust of gusts) {
      const age = gust.age - arrival(stem, width, gust) - .1 * u
      force += .39 * gust.direction * gust.strength * pressure(age)
    }
    const angle = force * u * flexibility
    const cos = Math.cos(angle), sin = Math.sin(angle)
    const { x, y } = segments[i]
    points.push({
      x: points[i].x + cos * x - sin * y,
      y: points[i].y + sin * x + cos * y,
    })
  }
  return points
}

// A tapered brush stroke with a few grains along its edge. All coordinates
// are local to the joint, so stems, leaves and seeds stay connected.
function blade(ctx: Ctx, length: number, width: number, curve: number) {
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(length * .44, -curve - width, length, 0)
  ctx.quadraticCurveTo(length * .54, -curve + width, 0, 0)
  ctx.closePath()
}

function plume(ctx: Ctx, stem: Stem, points: Point[], t: number) {
  const { fullness, base } = stem
  for (let i = 1; i < joints; i++) {
    if (i === 3 || i === 11 || (fullness < .5 && i % 2 === 0)) continue
    const p = points[i], next = points[i + 1]
    const leaf = i < 3
    const variation = Math.sin(base * .87 + i * 8.12)
    const length = leaf ? 55 + 24 * variation : (14 + 35 * fullness) * (1 - (i - 4) * .087 + .13 * variation)
    const flicker = Math.sin(base + i * 6.7 + t * 2)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(Math.atan2(next.y - p.y, next.x - p.x) +
      (leaf ? (i === 1 ? .58 : -.46) : .78 - .074 * (i - 4) + .09 * variation) + .036 * flicker)
    ctx.globalAlpha = leaf ? .72 : .91 + variation * .08
    ctx.beginPath()
    blade(ctx, length, leaf ? 1.65 : .85 + fullness * (2.18 + .45 * variation), length * (leaf ? .28 : .21))
    if (!leaf && fullness > .45) {
      for (let j = 0; j < 6; j++) {
        const u = .26 + j * .126
        ctx.save()
        ctx.translate(length * u, -.42 * length * u * (1 - u))
        ctx.rotate(.44 + .12 * Math.sin(i + j))
        blade(ctx, 3 + 3 * fullness, 1.3, 1)
        ctx.restore()
      }
    }
    ctx.fill()
    ctx.restore()
  }
}

function release(ctx: Ctx, stem: Stem, width: number, t: number, gust: Gust) {
  const age = gust.age - arrival(stem, width, gust) - .26
  if (age < 0 || age >= .82 || gust.strength < .38) return
  // Evaluate the tip at detachment, not its current position. A loose
  // seed no longer moves with the parent as the stalk springs back.
  const then = { ...gust, age: gust.age - age }
  const tip = pose(stem, width, t - age, [then])[joints]
  const u = age / .82
  ctx.save()
  ctx.translate(tip.x + gust.direction * u * width * .18 * gust.strength,
    tip.y - Math.sin(u * 2.6) * (64 + 30 * Math.sin(stem.base)) * gust.strength)
  ctx.rotate(gust.direction * (u * 2.3 + Math.sin(u * 7 + stem.base)))
  ctx.globalAlpha = gust.strength * (1 - fade(.45, 1, u))
  ctx.beginPath()
  blade(ctx, 10, 2.4, 2)
  ctx.fill()
  ctx.restore()
}

export function reeds(
  ctx: Ctx, plants: Stem[], width: number, height: number, t: number, gusts: Gust[], daylight: number, scroll: number,
) {
  ctx.save()
  ctx.translate(0, height + 3)
  for (const stem of plants) {
    const points = pose(stem, width, t, gusts)
    const tone = .67 + stem.fullness * .27
    const ink = `rgb(${(103 + 152 * daylight) * tone},${(134 + 75 * daylight) * tone},${(183 - 32 * daylight) * tone})`
    ctx.save()
    // Foreground parallax is a rigid translation, never a scale of the shore.
    ctx.translate(0, scroll * (6 + stem.fullness * 16))
    ctx.lineWidth = .92 + stem.fullness * 1.35
    ctx.strokeStyle = ink
    ctx.fillStyle = ink
    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)
    for (const p of points) ctx.lineTo(p.x, p.y)
    ctx.stroke()
    if (stem.fullness) plume(ctx, stem, points, t)
    if (stem.fullness > .7) {
      for (const gust of gusts) release(ctx, stem, width, t, gust)
    }
    ctx.restore()
  }
  ctx.restore()
}
