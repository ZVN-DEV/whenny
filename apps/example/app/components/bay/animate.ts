import { whenny } from 'whenny'
import { breeze } from './breeze'
import { celestial, orbit, paint } from './motion'
import { expose, lighting, separatePrint, tall, wide } from './print'
import { sunlight } from './sunlight'

// Keep the expensive print separation outside React and the frame loop.
export function animateBay(
  terrain: HTMLCanvasElement,
  canvas: HTMLCanvasElement,
  cover: HTMLElement,
  moving: boolean,
) {
  const background = terrain.getContext('2d', { alpha: false })
  const ctx = canvas.getContext('2d')
  if (!ctx || !background) return
  const wind = breeze()
  let disposed = false
  let running = moving
  let visible = true
  let frame = 0
  let timer = 0
  let seconds = 0
  let last = 0
  let scroll = 0
  let current: HTMLImageElement | undefined
  let draw: ((now: number) => void) | undefined

  function tick(now: number) {
    if (document.hidden || !visible || !draw) return
    if (running) frame = requestAnimationFrame(tick)
    if (last && now - last < 1000 / 30 - 1) return
    if (last) seconds += Math.min(70, now - last) / 1000
    last = now
    draw(now)
  }

  function refresh() {
    cancelAnimationFrame(frame)
    last = 0
    if (document.hidden || !visible) wind.clear()
    tick(performance.now())
  }

  function point(e: PointerEvent) {
    if (!running || !draw || !visible) return
    if (!e.isPrimary || (e.target instanceof Element && e.target.closest('a, button'))) {
      wind.leave()
      return
    }
    wind.move(e.clientX, e.clientY, performance.now())
  }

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
    wind.clear()
    cover.dataset.ready = 'false'
    cover.classList.remove('after-dark')
    draw = updateLight = undefined
    refresh()
    image.onload = () => {
      if (disposed || current !== image || !ctx || !background) return
      const print = separatePrint(image, layout)
      terrain.width = canvas.width = print.width
      terrain.height = canvas.height = print.height
      let minute = -1
      updateLight = () => {
        const now = whenny.now()
        const key = Math.floor(now.valueOf() / 60_000)
        if (minute === key) return
        minute = key
        const sun = sunlight(now.toDate(), now.zone)
        expose(background, print, sun)
        const disk = celestial(print, image, sun)
        const { x, y } = orbit(print, sun)
        cover.style.setProperty('--clock-x', x / print.width * 100 + '%')
        cover.style.setProperty('--clock-y', y / print.height * 100 + '%')
        cover.classList.toggle('after-dark', lighting(sun).dark)
        draw = timestamp => paint(ctx, print, sun, disk, seconds, scroll, wind.sample(timestamp))
        cover.dataset.ready = 'true'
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
  cover.addEventListener('pointerdown', point, { passive: true })
  cover.addEventListener('pointermove', point, { passive: true })
  cover.addEventListener('pointercancel', wind.leave)
  cover.addEventListener('pointerleave', wind.leave)
  cover.addEventListener('pointerup', wind.leave)
  load()

  return {
    move(value: boolean) {
      running = value
      if (!value) {
        wind.clear()
        scroll = 0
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
      cover.removeEventListener('pointerdown', point)
      cover.removeEventListener('pointermove', point)
      cover.removeEventListener('pointercancel', wind.leave)
      cover.removeEventListener('pointerleave', wind.leave)
      cover.removeEventListener('pointerup', wind.leave)
    },
  }
}
