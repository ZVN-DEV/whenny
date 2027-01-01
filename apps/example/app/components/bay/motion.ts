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

function sea(ctx: Ctx, print: Print, plate: HTMLCanvasElement, sun: Sunlight, t: number, gusts: Gust[]) {
  const { water, layout, width, height } = print
  const { horizon } = layout
  const { x } = orbit(print, sun)
  ctx.save()
  ctx.clip(water, 'evenodd')
  for (let row = horizon; row < height; row += 2) {
    const depth = (row - horizon) / (height - horizon)
    const swell = Math.sin(.24 * row - t * 1.32) + .6 * Math.cos(.51 * row - t * 2.7)
    const shift = (1.4 + depth * 3.6) * swell
    ctx.drawImage(plate, 0, row, width, 2, shift, row, width, 2)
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

// The far bank responds a little later. Each bank rebounds once before
// settling back into its quiet sway.
function bend(gust: Gust, left: number) {
  const upwind = (left === 0) === (gust.direction > 0)
  const t = gust.age - (upwind ? 0 : .69)
  const push = fade(0, .22, t) * (1 - fade(.22, .68, t))
  const recoil = fade(.48, .74, t) * (1 - fade(.74, 1.1, t))
  return gust.strength * gust.direction * (push * 16 - recoil * 4)
}

// Shear from the stems, not the roots. Vary the wind between the banks.
function wind(ctx: Ctx, print: Print, plate: HTMLCanvasElement, t: number, gusts: Gust[]) {
  const { width, height, layout } = print
  for (const [left, right, top] of layout.grass) {
    const gust = Math.sin(t * 1.31 + left) * 3.5 + Math.sin(t * 2.1) * 1.4
    const push = gusts.reduce((sum, pulse) => sum + bend(pulse, left), 0)
    const inset = 24
    ctx.save()
    ctx.beginPath()
    ctx.rect(left, top, right - left, height - top)
    ctx.clip()
    for (let y = top; y < height; y += 3) {
      const d = (y - top) / (height - top)
      const drift = (gust + 2.2 * Math.sin(t * 2.5 - d * 2.5) + push) * (1 - d)
      const begin = Math.max(0, left - inset)
      const end = Math.min(width, right + inset)
      ctx.globalAlpha = fade(0, .19, d)
      ctx.drawImage(plate, begin, y, end - begin, 3, begin + drift, y, end - begin, 3)
    }
    ctx.restore()
  }
}

// A few loose seed heads follow a strong gust off the upwind bank.
function seeds(ctx: Ctx, print: Print, { age, direction, strength }: Gust, dark: boolean) {
  if (strength < .35) return
  const { width, height, layout } = print
  const [left, right, top] = layout.grass[direction > 0 ? 0 : 1]
  ctx.save()
  ctx.fillStyle = dark ? '#cee4ff' : '#ffe1a2'
  for (let i = 1; i <= 7; i++) {
    const t = (age - i * .04) / 1.5
    if (t <= 0 || t >= 1) continue
    const scale = .5 + scatter(i + 193) * .8
    const x = left + (.14 + .7 * scatter(i)) * (right - left)
    const y = top + (height - top) * (.18 + .42 * scatter(i + 35))
    const lift = (100 + 160 * scatter(i + 62)) * strength
    ctx.save()
    ctx.globalAlpha = .86 * strength * fade(0, .12, t) * (1 - fade(.54, 1, t))
    ctx.translate(x + direction * t * width * (.19 + scale * .17) * strength,
      y - lift * Math.sin(t * 2.3) + 11 * Math.sin(t * 8 + i))
    ctx.rotate(direction * (.65 * Math.sin(i + t * 9) + t * 2.5 - .8))
    ctx.scale(scale, scale * (.3 + Math.abs(Math.cos(i + t * 7))))
    ctx.beginPath()
    ctx.moveTo(-6, 1)
    ctx.quadraticCurveTo(-1, -3, 6, 0)
    ctx.quadraticCurveTo(1, 1.5, -6, 1)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

export function paint(
  ctx: Ctx, print: Print, plate: HTMLCanvasElement, sun: Sunlight, disk: HTMLCanvasElement,
  t: number, scroll: number, gusts: Gust[],
) {
  const { width, height, layout } = print
  ctx.drawImage(plate, 0, 0)
  ctx.save()
  // Anchor the perspective at the waterline. Nearby layers travel farther
  // than the islands, which in turn move faster than the distant ridges.
  const depth = height - layout.horizon
  ctx.translate(0, layout.horizon)
  ctx.scale(1, 1 + scroll * .14)
  ctx.translate(0, -layout.horizon)
  ctx.drawImage(plate, 0, layout.horizon, width, depth, 0, layout.horizon, width, depth)
  sea(ctx, print, plate, sun, t, gusts)
  wind(ctx, print, plate, t, gusts)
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
  for (const gust of gusts) seeds(ctx, print, gust, sun.altitude < -2)
}
