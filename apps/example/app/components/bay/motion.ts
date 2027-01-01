import { reeds } from './reeds'
import { sailboat } from './sailboat'
import type { Gust } from './breeze'
import { birds } from './gulls'
import { fade, type Sunlight } from './sunlight'
import { lighting, surface, tall, type Print } from './print'

type Ctx = CanvasRenderingContext2D

// The poster's sun is also the clock. The minimum altitude leaves the dial
// clear of the land. Below civil twilight the cool paper moon takes over.
export function orbit(print: Print, sun: Sunlight) {
  const { width, layout } = print
  const { altitude, eastWest } = sun
  const portrait = layout === tall
  const radius = layout.disk[2]
  const rise = Math.sqrt(fade(-1, 50, Math.abs(altitude + 1)))
  const x = layout.disk[0] + eastWest * width * (portrait ? .068 : .025)
  const y = layout.horizon - radius - 3 - rise * (portrait ? 185 : 176)
  return { x, y, radius }
}

export function celestial(print: Print, image: HTMLImageElement, sun: Sunlight) {
  const [x, y, r, ry] = print.layout.disk
  const { daylight, brightness } = lighting(sun)
  const disk = surface(r * 2, r * 2)
  disk.beginPath()
  disk.arc(r, r, r, 0, Math.PI * 2)
  disk.clip()
  // Use the grain from the printed disk for both the sun and the moon.
  disk.drawImage(image, x - r + 10, y - ry + 12, r * 2 - 20, ry * 2 - 24, 0, 0, r * 2, r * 2)
  const pixels = disk.getImageData(0, 0, r * 2, r * 2)
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    const grain = (data[i + 1] - 74) * .88
    data[i] = 251 + grain
    data[i+1] = 234 - daylight * (166 - 21 * brightness) + grain
    data[i+2] = 183 - daylight * 166 + grain
  }
  disk.putImageData(pixels, 0, 0)
  return disk.canvas
}

// Fixed, irregular flecks, like ink left on the screen between impressions.
function scatter(index: number) {
  const a = Math.sin(index * 78.233) * 43758.5453
  return a - Math.floor(a)
}

function sky(ctx: Ctx, print: Print, sun: Sunlight, disk: HTMLCanvasElement, t: number) {
  const { x, y, radius } = orbit(print, sun)
  const { daylight, blueHour } = lighting(sun)
  const { width, layout } = print
  const dark = 1 - daylight
  if (dark > 0) {
    ctx.fillStyle = '#fff7d8'
    for (let i = 1; i < 175; i++) {
      const sx = width * scatter(i)
      const sy = layout.clouds * scatter(i + 175)
      const size = .7 + scatter(i + 350) ** 5 * 2.4
      ctx.globalAlpha = dark * (.7 - .48 * blueHour) * (.74 + .25 * Math.sin(i + t * .84))
      ctx.fillRect(sx, sy, size, size)
    }
    ctx.globalAlpha = 1
  }
  const glow = ctx.createRadialGradient(x, y, radius * .98, x, y, radius * 1.65)
  glow.addColorStop(0, dark > .5 ? '#ffe8ae3b' : '#ff92402e')
  glow.addColorStop(1, '#ffecd300')
  ctx.fillStyle = glow
  ctx.fillRect(x - radius * 1.65, y - radius * 1.65, 3.3 * radius, 3.3 * radius)
  ctx.drawImage(disk, x - radius, y - radius)
  if (daylight > 0) {
    ctx.save()
    ctx.globalAlpha = fade(0, .24, daylight)
    birds(ctx, width, layout === tall, t, { x, y, radius })
    ctx.restore()
  }
}

function sea(ctx: Ctx, print: Print, sun: Sunlight, t: number, gusts: Gust[]) {
  const { water, layout, width, height } = print
  const { horizon } = layout
  const { x } = orbit(print, sun)
  ctx.save()
  ctx.clip(water, 'evenodd')
  // Small opposing wave trains. Only ink on the water moves, never the
  // shore pixels or a displaced copy of the plate.
  for (let i = 0; i < 460; i++) {
    const d = scatter(i + 491)
    const phase = i * 1.93 + t * (1.2 + scatter(i) * .7)
    const swell = .5 + .5 * Math.sin(phase)
    const x = width * (.21 + scatter(i + 209) * .72) + Math.sin(t + i) * (2 + d * 6)
    const y = horizon + (height - horizon) * d + d * Math.cos(phase) * 1.4
    const length = (5 + d * 24) * (.44 + swell) * (.54 + .6 * scatter(i + 108))
    ctx.globalAlpha = .36 * swell * swell
    ctx.fillStyle = '#102b52'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + length * .4, y + 2.5 * d + 1, x + length, y)
    ctx.fill()
    ctx.fillStyle = sun.altitude < -2 ? '#a0c5ea' : '#fff1cb'
    ctx.fillRect(x + length * .18, y - .8, length * .46, .6 + d)
    ctx.fillRect(x + length * .74, y - .4, length * .11, .5 + d)
  }
  // Broken lines of reflected light get longer as the water gets closer.
  ctx.fillStyle = sun.altitude < -2 ? '#e1efff' : '#fff8cb'
  for (let i = 0; i < 165; i++) {
    const d = scatter(i + 56)
    const wave = t * (1.3 + scatter(i) * 1.8) + i
    const glint = (Math.sin(wave) * .5 + .5) ** 4
    const size = (3 + d * 16) * glint
    const sx = x + (scatter(i + 244) + scatter(i + 94) - 1) * width * .15
    ctx.globalAlpha = (.72 - .34 * d) * glint
    ctx.fillRect(sx + 6 * Math.cos(wave), horizon + (height - horizon) * d, size, 1 + d)
  }
  for (const gust of gusts) ripples(ctx, print, gust)
  ctx.restore()
}

// The gust travels, but the highlights stay on the water, brightening in
// sequence. Sparse, broken edges keep them close to the ink in the print.
function ripples(ctx: Ctx, print: Print, { age, direction, strength }: Gust) {
  const { width, height, layout } = print
  const front = direction > 0 ? .23 + age * .63 : 1.04 - age * .63
  const intensity = strength * fade(0, .14, age) * (1 - fade(1, 1.4, age))
  if (!intensity) return

  for (let i = 0; i < 560; i++) {
    const depth = scatter(i + 343)
    const position = .24 + scatter(i + 81) * .7
    const distance = (front - position + .05 * Math.sin(depth * 7)) * direction
    if (distance < -.1 || distance > .21) continue
    const peak = fade(-.1, 0, distance) * (1 - fade(0, .21, distance))
    const glint = .5 + .5 * Math.sin(age * 13 + i)
    const x = position * width + distance * direction * 36
    const y = layout.horizon + depth * (height - layout.horizon)
    const length = (6 + depth * 19) * (.35 + glint)
    ctx.globalAlpha = intensity * peak * glint
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + length * .38, y - 1 - depth * 5, x + length, y)
    ctx.fill()
    ctx.fillRect(x + length + 2, y, length * .21, 1)
  }
  ctx.globalAlpha = 1
}

export function paint(
  ctx: Ctx, print: Print, sun: Sunlight, disk: HTMLCanvasElement,
  t: number, scroll: number, gusts: Gust[],
) {
  const { width, height, layout } = print
  ctx.clearRect(0, 0, width, height)
  const { daylight } = lighting(sun)
  sea(ctx, print, sun, t, gusts)
  sailboat(ctx, print, t, gusts, daylight)
  ctx.save()
  if (sun.altitude < 4) {
    const [lx, ly] = layout.lamp
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34)
    glow.addColorStop(0, '#fff8d3')
    glow.addColorStop(.18, '#ffb54bbc')
    glow.addColorStop(1, '#ffa34700')
    ctx.globalAlpha = (1 - fade(-4, 4, sun.altitude)) * (.74 + .26 * Math.cos(t * 1.6))
    ctx.fillStyle = glow
    ctx.fillRect(lx - 34, ly - 34, 68, 68)
  }
  ctx.restore()
  sky(ctx, print, sun, disk, t)
  reeds(ctx, print.plants, width, height, t, gusts, daylight, scroll)
}
