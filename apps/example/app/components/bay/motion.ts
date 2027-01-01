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

function birds(ctx: Ctx, print: Print, t: number) {
  const { bird, layout, width } = print
  const portrait = layout === tall
  const x0 = portrait ? -.05 : .485
  const speed = portrait ? 28 : 33
  const span = width * (1.15 - x0)
  for (let i = 0; i < 4; i++) {
    const x = x0 * width + ((span * (portrait ? .28 : .16) + t * speed + [0, -43, 58, 18][i]) % span)
    const y = (portrait ? 1193 : 281) + [0, 56, 27, 103][i]
      + Math.sin(t * .51 + i * 1.7) * 19 + Math.cos(t * .22) * 26
    const phase = t * (3.7 + i * .34) + i * 3
    const flap = Math.sin(phase) * fade(-.3, .52, Math.sin(t * .9 + i)) * .65
    const size = [1, .52, .68, .46][i] * (.91 + .12 * Math.sin(t * .23 + i))
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    ctx.rotate(.08 + .1 * Math.cos(t * .78 + i))
    ctx.globalAlpha = fade(x0, x0 + .11, x / width)
    const half = bird.width / 2
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.transform(1, side * flap, 0, 1, 0, 0)
      const left = side < 0 ? -half : 0
      ctx.drawImage(bird, left + half, 0, half, bird.height, left, -bird.height * .56, half, bird.height)
      ctx.restore()
    }
    ctx.restore()
  }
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
  if (daylight > .05) birds(ctx, print, t)
  ctx.drawImage(disk, x - radius, y - radius)
}

function sea(ctx: Ctx, print: Print, plate: HTMLCanvasElement, sun: Sunlight, t: number) {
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
  ctx.restore()
}

// Shear from the stems, not the roots. Vary the wind between the banks.
function wind(ctx: Ctx, print: Print, plate: HTMLCanvasElement, t: number, lean: number) {
  const { width, height, layout } = print
  for (const [left, right, top] of layout.grass) {
    const gust = Math.sin(t * 1.31 + left) * 3.5 + Math.sin(t * 2.1) * 1.4
    const inset = 12
    ctx.save()
    ctx.beginPath()
    ctx.rect(left, top, right - left, height - top)
    ctx.clip()
    for (let y = top; y < height; y += 3) {
      const d = (y - top) / (height - top)
      const drift = (gust + 2.2 * Math.sin(t * 2.5 - d * 2.5) + lean * 4) * (1 - d)
      const begin = Math.max(0, left - inset)
      const end = Math.min(width, right + inset)
      ctx.globalAlpha = fade(0, .19, d)
      ctx.drawImage(plate, begin, y, end - begin, 3, begin + drift, y, end - begin, 3)
    }
    ctx.restore()
  }
}

export function paint(
  ctx: Ctx, print: Print, plate: HTMLCanvasElement, sun: Sunlight, disk: HTMLCanvasElement,
  t: number, lean: number, scroll: number,
) {
  const { width, height, layout } = print
  ctx.drawImage(plate, 0, 0)
  ctx.save()
  // Anchor the perspective at the waterline. Nearby layers travel farther
  // than the islands, which in turn move faster than the distant ridges.
  const depth = height - layout.horizon
  ctx.translate(0, layout.horizon)
  ctx.transform(1, 0, -lean * 15 / depth, 1 + scroll * .14, 0, 0)
  ctx.translate(0, -layout.horizon)
  ctx.drawImage(plate, 0, layout.horizon, width, depth, 0, layout.horizon, width, depth)
  sea(ctx, print, plate, sun, t)
  wind(ctx, print, plate, t, lean)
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
}
