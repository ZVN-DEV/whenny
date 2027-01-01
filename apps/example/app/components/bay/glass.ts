import { surface } from './print'

type Point = { x: number; y: number; born: number }

// A short, feathered trail of refraction, with no pointer capture or
// preventDefault: a finger can still scroll and links stay selectable.
export function glass() {
  const radius = 100
  const size = radius * 2
  const lens = surface(size, size)
  const feather = lens.createRadialGradient(radius, radius, 0, radius, radius, radius)
  feather.addColorStop(0, '#000c')
  feather.addColorStop(.48, '#0007')
  feather.addColorStop(1, '#0000')
  const points: Point[] = []
  const life = 820

  function move(x: number, y: number) {
    const born = performance.now()
    const last = points[points.length - 1]
    if (last && Math.hypot(last.x - x, last.y - y) < 12) {
      Object.assign(last, { x, y, born })
      return
    }
    points.push({ x, y, born })
    if (points.length > 16) points.shift()
  }

  function refract(ctx: CanvasRenderingContext2D, now: number) {
    while (points.length && now - points[0].born >= life) points.shift()
    for (let i = 0; i < points.length; i++) {
      const point = points[i]
      const age = (now - point.born) / life
      const opacity = (1 - age) ** 2
      const x = point.x - radius
      const y = point.y - radius
      const swell = 12 * opacity
      lens.clearRect(0, 0, size, size)
      lens.drawImage(ctx.canvas, x + swell, y + swell, size - 2 * swell, size - 2 * swell, 0, 0, size, size)
      lens.fillStyle = '#fff3ce20'
      lens.fillRect(0, 0, size, size)
      lens.globalCompositeOperation = 'destination-in'
      lens.fillStyle = feather
      lens.fillRect(0, 0, size, size)
      lens.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = opacity * (i === points.length - 1 ? 1 : .48)
      ctx.drawImage(lens.canvas, x, y)
    }
    ctx.globalAlpha = 1
  }

  return { move, refract, clear: () => { points.length = 0 } }
}
