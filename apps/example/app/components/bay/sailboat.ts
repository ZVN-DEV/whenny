import type { Gust } from './breeze'
import type { Print } from './print'
import { fade } from './sunlight'

export function sailboat(ctx: CanvasRenderingContext2D, print: Print, t: number, gusts: Gust[], daylight: number) {
  const { x, y, size } = print.layout.boat
  const bob = Math.sin(t * 1.76) + .37 * Math.sin(t * 2.52)
  const roll = Math.sin(t * 1.76 - .8) * .036
  const drift = Math.sin(t * .073) * 15
  let wind = 0
  for (const gust of gusts) {
    const crossing = gust.direction > 0 ? x / print.width : 1 - x / print.width
    const age = gust.age - .75 * crossing
    wind += gust.direction * gust.strength * fade(0, .26, age) * (1 - fade(.26, 1, age))
  }

  ctx.save()
  ctx.translate(x + size * drift, y + size * bob)
  ctx.scale(size, size)
  const sail = daylight > .42 ? '#ffe6b6' : '#b9d4f6'
  ctx.fillStyle = sail
  // Ripples from the hull and a broken reflection below it.
  for (let i = 0; i < 15; i++) {
    const progress = (i / 15 + t * .32) % 1
    ctx.globalAlpha = .62 * (1 - progress)
    ctx.fillRect(-9 - 59 * progress, 1 + Math.sin(i * 9 + t * 2) * 2, 8, 1.2)
    ctx.globalAlpha = .33 * (1 - progress)
    ctx.fillRect(Math.cos(i * 8 + t) * 4 - 6, 2 + i * 1.3, 12 * (1 - progress), .9)
  }
  ctx.globalAlpha = 1
  ctx.rotate(roll + wind * .095)
  ctx.fillStyle = '#172f52'
  ctx.beginPath()
  ctx.moveTo(-13, -5)
  ctx.lineTo(14, -6)
  ctx.lineTo(8, 0)
  ctx.lineTo(-9, 0)
  ctx.fill()
  ctx.fillRect(-.6, -32, 1.2, 28)
  ctx.fillStyle = sail
  ctx.fillRect(-9, -3, 18, 1.8)
  const billow = Math.sin(t * 2.3) * .7 + 3 * wind
  ctx.beginPath()
  ctx.moveTo(-1.4, -30)
  ctx.quadraticCurveTo(-4 + billow, -18, -12, -7)
  ctx.lineTo(-1.4, -7)
  ctx.moveTo(1, -31)
  ctx.quadraticCurveTo(3 + billow, -19, 10, -8)
  ctx.lineTo(1, -7)
  ctx.fill()
  ctx.restore()
}
