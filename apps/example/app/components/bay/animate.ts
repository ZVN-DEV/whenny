import { whenny } from 'whenny'
import { glass } from './glass'
import { celestial, orbit, paint } from './motion'
import { expose, lighting, separatePrint, tall, wide } from './print'
import { sunlight } from './sunlight'

// Keep the expensive print separation outside React and the frame loop.
export function animateBay(canvas: HTMLCanvasElement, cover: HTMLElement, moving: boolean) {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) return
  const pane = glass()
  let disposed = false
  let running = moving
  let visible = true
  let frame = 0
  let timer = 0
  let seconds = 0
  let last = 0
  let target = 0
  let lean = 0
  let scroll = 0
  let current: HTMLImageElement | undefined
  let draw: ((now: number) => void) | undefined

  function tick(now: number) {
    if (document.hidden || !visible || !draw) return
    if (running) frame = requestAnimationFrame(tick)
    if (last && now - last < 1000 / 30 - 1) return
    if (last) seconds += Math.min(70, now - last) / 1000
    last = now
    lean += (target - lean) * .09
    draw(now)
  }

  function refresh() {
    cancelAnimationFrame(frame)
    last = 0
    if (document.hidden || !visible) pane.clear()
    tick(performance.now())
  }

  function point(e: PointerEvent) {
    if (!running || !draw || !visible) return
    const box = canvas.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width
    const y = (e.clientY - box.top) / box.height
    target = x * 2 - 1
    pane.move(x * canvas.width, y * canvas.height)
  }

  function reset() { target = 0 }

  function depth() {
    if (!running || !visible) return
    const box = cover.getBoundingClientRect()
    scroll = Math.min(1, Math.max(0, -box.top / box.height))
  }

  let updateLight: (() => void) | undefined
  function sync() {
    clearTimeout(timer)
    if (!document.hidden && visible) {
      updateLight?.()
      depth()
      timer = window.setTimeout(sync, 60_000 - Date.now() % 60_000)
    }
    refresh()
  }

  function load() {
    const layout = canvas.clientWidth > canvas.clientHeight ? wide : tall
    if (current?.getAttribute('src') === layout.url) return
    const image = new Image()
    current = image
    canvas.dataset.ready = 'false'
    cover.classList.remove('after-dark')
    draw = updateLight = undefined
    refresh()
    image.onload = () => {
      if (disposed || current !== image || !ctx) return
      const print = separatePrint(image, layout)
      canvas.width = print.width
      canvas.height = print.height
      let minute = -1
      updateLight = () => {
        const now = whenny.now()
        const key = Math.floor(now.valueOf() / 60_000)
        if (minute === key) return
        minute = key
        const sun = sunlight(now.toDate(), now.zone)
        const plate = expose(print, sun)
        const disk = celestial(print, image, sun)
        const { x, y } = orbit(print, sun)
        cover.style.setProperty('--clock-x', x / print.width * 100 + '%')
        cover.style.setProperty('--clock-y', y / print.height * 100 + '%')
        cover.classList.toggle('after-dark', lighting(sun).dark)
        draw = timestamp => {
          paint(ctx, print, plate, sun, disk, seconds, lean, scroll)
          if (running) pane.refract(ctx, timestamp)
        }
        canvas.dataset.ready = 'true'
      }
      sync()
    }
    image.src = layout.url
  }

  const resize = new ResizeObserver(load)
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  resize.observe(canvas)
  observer.observe(cover)
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('scroll', depth, { passive: true })
  cover.addEventListener('pointermove', point, { passive: true })
  cover.addEventListener('pointerleave', reset)
  cover.addEventListener('pointerup', reset)
  load()

  return {
    move(value: boolean) {
      running = value
      if (!value) {
        pane.clear()
        lean = target = scroll = 0
      }
      sync()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      resize.disconnect()
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('scroll', depth)
      cover.removeEventListener('pointermove', point)
      cover.removeEventListener('pointerleave', reset)
      cover.removeEventListener('pointerup', reset)
    },
  }
}
