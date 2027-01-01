'use client'

import { useEffect, useState } from 'react'
import { whenny } from 'whenny'

const dial = Array.from({ length: 60 }, (_, i) => (
  <path key={i} transform={`rotate(${i * 6})`}
    d={i % 5 === 0 ? 'M0 -92v10' : 'M0 -92v3'}
    strokeWidth={i % 5 === 0 ? 2.2 : 0.75} />
))

/** The sun is part of the print. Only the dial and hands are drawn here. */
export function SunClock({ initialTime }: { initialTime: number }) {
  const [localTime, setLocalTime] = useState<number>()
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer: ReturnType<typeof setTimeout>
    function update() {
      clearTimeout(timer)
      if (document.hidden) return
      const now = Date.now()
      setLocalTime(now)
      const step = reduced.matches ? 60_000 : 1000
      timer = setTimeout(update, step - now % step)
    }
    update()
    document.addEventListener('visibilitychange', update)
    reduced.addEventListener('change', update)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', update)
      reduced.removeEventListener('change', update)
    }
  }, [])

  const now = localTime === undefined ? whenny(initialTime).utc() : whenny(localTime)
  const minute = now.minute + now.second / 60
  const hour = (now.hour % 12) + minute / 60
  return (
    <svg className="sun-clock" viewBox="-100 -100 200 200" role="img"
      aria-label={now.clock + ' in ' + now.zone} fill="currentColor">
      <g stroke="currentColor">
        {dial}
        <path d="M0 0V-49" strokeWidth="5.5" transform={`rotate(${hour * 30})`} />
        <path d="M0 0V-72" strokeWidth="3.7" transform={`rotate(${minute * 6})`} />
      </g>
      <circle r="5.4" />
      <g className="seconds" transform={`rotate(${now.second * 6})`}>
        <path d="M0 17V-80" stroke="#fff6d8" strokeWidth="1.2" />
        <circle r="2.35" fill="#fff6d8" />
      </g>
    </svg>
  )
}
