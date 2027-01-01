import { fade } from './sunlight'

type Context = CanvasRenderingContext2D

// Offsets in the original print, plus individual wing spans and timing.
const flock = [
  { dx: 0, dy: 0, scale: 1, delay: 1.1, period: 6.6 },
  { dx: -43, dy: 62, scale: .52, delay: 3.4, period: 5.7 },
  { dx: 62, dy: 32, scale: .62, delay: .3, period: 7.1 },
  { dx: 18, dy: 100, scale: .46, delay: 2.2, period: 6.2 },
]

// Two wingbeats followed by a long glide. The wrist follows the shoulder
// and folds back on recovery. Project both segments at their real lengths.
function wing(ctx: Context, side: number, bank: number, phase: number) {
  const power = fade(0, .3, phase) * (1 - fade(1.72, 2.1, phase))
  const angle = phase * Math.PI * 2
  const arm = -.28 - .43 * power * Math.sin(angle)
  const hand = .04 - .63 * power * Math.sin(angle - .75)
  const wristX = 19 * Math.cos(arm)
  const wristY = 19 * Math.sin(arm)

  ctx.save()
  ctx.rotate(-bank)
  ctx.scale(side, 1)
  ctx.beginPath()
  ctx.moveTo(-2, -1)
  ctx.quadraticCurveTo(wristX * .45, wristY - 3, wristX, wristY - 3)
  // Pivot the tapered outer feathers with the wrist. The trailing edge
  // stays behind the leading edge, even at the top of the upstroke.
  ctx.save()
  ctx.translate(wristX, wristY)
  ctx.rotate(hand)
  ctx.bezierCurveTo(8, -3, 19, -1, 25, 0)
  ctx.quadraticCurveTo(18, 1.6, 12, 1.8)
  ctx.restore()
  ctx.lineTo(wristX, wristY + 2)
  ctx.bezierCurveTo(wristX - 5, wristY + 2, 7, 3, 0, 3)
  ctx.fill()
  ctx.restore()
}

// The beak points left. The head, back and tail move as one shape.
let body: Path2D | undefined

export function birds(
  ctx: Context, width: number, portrait: boolean, t: number,
  sun: { x: number; y: number; radius: number },
) {
  const left = portrait ? -65 : width * .43
  const span = width + 82 - left
  const start = portrait ? 275 : 943
  const speed = portrait ? 41 : 31
  body ??= new Path2D('M-17 -3.5L-13 -4.5Q-11 -7 -7 -4Q-4 -2 1 -2L12 1L15 0Q14 4 6 6L7 4Q0 6 -8 -1L-12 -3Z')

  for (const { dx, dy, scale, delay, period } of flock) {
    const travel = (width + 82 - start - dx + t * speed) % span
    const x = width + 82 - travel
    // On the wide print, catch an updraft before the headline and exit
    // above it. On phones the open sky runs all the way to the left edge.
    const climb = portrait ? 0 : 1 - fade(.44, .64, x / width)
    const swell = Math.sin(.42 * t + delay) * 8 + Math.cos(.27 * t) * 8
    // Follow the upper part of the disc when the sun is high. Keep the
    // center clear and let the smaller, distant birds lead the turn.
    const level = portrait ? 1204 : 349
    const arc = 1 - fade(.15, 1.35, Math.abs(x - sun.x) / sun.radius)
    const clearance = Math.max(0, level - sun.y + sun.radius * .78)
    const y = level + dy * (1 - .68 * climb - .22 * arc) + swell - 447 * climb - clearance * arc
    const phase = ((t + period - delay) % period) * (1.9 - .32 * scale)
    const size = scale * (portrait ? .85 : 1 - .5 * climb) * (1 - .28 * arc)
    const bank = .29 + .13 * Math.sin(.53 * t + delay)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(.48 * Math.sin(Math.PI * climb) + (x < sun.x ? -1 : 1) * .32 * Math.sin(Math.PI * arc))
    ctx.scale(size, size)
    ctx.fillStyle = '#1b2331'
    wing(ctx, -1, bank, phase)
    ctx.fillStyle = '#141b28'
    ctx.fill(body)
    wing(ctx, 1, bank, phase)
    ctx.restore()
  }
}
