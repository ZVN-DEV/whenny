export type Gust = { direction: number; strength: number; age: number }

// Sample a short horizontal stroke, not the cursor's resting position.
// Touch scrolling, small jitters and the initial pointer entry stay quiet.
export function breeze() {
  let anchor: { x: number; y: number; time: number } | undefined
  const pulses: { start: number; direction: number; strength: number }[] = []
  let lastSweep = -Infinity
  let lastDirection = 0

  function move(x: number, y: number, time: number) {
    const from = anchor
    if (!from || time - from.time > 180) {
      anchor = { x, y, time }
      return
    }
    const dx = x - from.x
    const dy = y - from.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return
    anchor = { x, y, time }
    if (Math.abs(dx) <= Math.abs(dy)) return

    const direction = Math.sign(dx)
    const speed = Math.abs(dx) / Math.max(8, time - from.time)
    const strength = Math.min(1, speed / 1.4)
    const last = pulses[pulses.length - 1]
    const continuing = direction === lastDirection && time - lastSweep < 180
    lastSweep = time
    lastDirection = direction
    if (continuing || (last && time - last.start < 420)) {
      // Build up the first puff instead of repeatedly firing as the pointer moves.
      if (last?.direction === direction && time - last.start < 150) {
        last.strength = Math.max(last.strength, strength)
      }
      return
    }
    pulses.push({ start: time, direction, strength })
  }

  function sample(time: number): Gust[] {
    while (pulses.length && time - pulses[0].start >= 1800) pulses.shift()
    return pulses.map(({ start, direction, strength }) => ({
      direction, strength, age: Math.max(0, time - start) / 1000,
    }))
  }

  return {
    move,
    sample,
    leave() {
      anchor = undefined
      lastDirection = 0
    },
    clear() {
      anchor = undefined
      lastDirection = 0
      pulses.length = 0
    },
  }
}
