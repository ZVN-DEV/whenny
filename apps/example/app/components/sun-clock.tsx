'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { whenny } from 'whenny'
import { animateBay } from './bay/animate'

const dial = Array.from({ length: 60 }, (_, i) => (
  <path key={i} transform={`rotate(${i * 6})`}
    d={i % 5 === 0 ? 'M0 -92v10' : 'M0 -92v3'}
    strokeWidth={i % 5 === 0 ? 2.2 : 0.75} />
))

export function SunClock({ initialTime }: { initialTime: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const terrain = useRef<HTMLCanvasElement>(null)
  const [playing, setPlaying] = useState(false)
  const bay = useRef<ReturnType<typeof animateBay>>()
  const [localTime, setLocalTime] = useState<number>()

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const element = canvas.current!
    bay.current = animateBay(terrain.current!, element, element.closest('.cover')!, !reduced.matches)
    const preference = () => setPlaying(!reduced.matches)
    preference()
    reduced.addEventListener('change', preference)
    return () => {
      reduced.removeEventListener('change', preference)
      bay.current?.dispose()
    }
  }, [])

  useEffect(() => {
    bay.current?.move(playing)
    let timer: ReturnType<typeof setTimeout>
    function update() {
      clearTimeout(timer)
      if (document.hidden) return
      const now = Date.now()
      setLocalTime(now)
      const step = playing ? 1000 : 60_000
      timer = setTimeout(update, step - now % step)
    }
    update()
    document.addEventListener('visibilitychange', update)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [playing])

  const now = localTime === undefined ? whenny(initialTime).utc() : whenny(localTime)
  const minute = now.minute + now.second / 60
  const hour = (now.hour % 12) + minute / 60
  const label = playing ? 'Pause scene motion' : 'Play scene motion'
  return (
    <>
      <div className="landscape">
        <canvas ref={terrain} className="terrain" aria-hidden="true" />
        <canvas ref={canvas} className="weather" aria-hidden="true" />
        <svg className="sun-clock" viewBox="-100 -100 200 200" role="img"
          aria-label={now.clock + ' in ' + now.zone} fill="currentColor">
          <g stroke="currentColor">
            {dial}
            <path d="M0 0V-49" strokeWidth="5.5" transform={`rotate(${hour * 30})`} />
            <path d="M0 0V-72" strokeWidth="3.7" transform={`rotate(${minute * 6})`} />
          </g>
          <circle r="5.4" />
          {playing && <g className="seconds" transform={`rotate(${now.second * 6})`}>
            <path d="M0 17V-80" stroke="#fff6d8" strokeWidth="1.2" />
            <circle r="2.35" fill="#fff6d8" />
          </g>}
        </svg>
      </div>
      <button type="button" className="motion-toggle" title={label} aria-label={label}
        onClick={() => setPlaying(value => !value)}>
        {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
      </button>
    </>
  )
}
