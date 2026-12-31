'use client'

import { useEffect, useState } from 'react'
import { whenny } from 'whenny'
import { CopyButton } from './copy'
import { DateType, sizes } from './date-type'
import './date-playground.css'

export function DatePlayground({ date }: { date: ReturnType<typeof whenny> }) {
  const [index, setIndex] = useState(2)
  const size = sizes[index]

  return (
    <div className="specimen">
      <DateType date={date} size={size} />
      <div className="expression">
        <CopyButton text={'whenny(date).' + size}>
          <code>whenny(date)<b>.{size}</b></code>
        </CopyButton>
      </div>
      <SizeScale index={index} choose={setIndex} output={date[size]} />
    </div>
  )
}

export function SizeScale({ index, choose, output }: {
  index: number
  choose: (index: number) => void
  output?: string
}) {
  const size = sizes[index]
  return (
    <div className="scale">
      <div className="ruler">
        <div className="ticks" aria-hidden="true">
          {Array.from({ length: 81 }, (_, n) => <i key={n} />)}
          <span style={{ left: index * 25 + '%' }} />
        </div>
        <input
          type="range" aria-label="Date size" aria-valuetext={output ? size + ': ' + output : size}
          min={0} max={4} step={1} value={index}
          onChange={event => choose(event.target.valueAsNumber)}
        />
      </div>
      <div className="size-labels">
        {sizes.map((item, i) => (
          <button key={item} aria-pressed={i === index} onClick={() => choose(i)}>
            .{item}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Today({ initialTime }: { initialTime: number }) {
  const [local, setLocal] = useState<number>()
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const sync = () => {
      clearTimeout(timer)
      const now = new Date()
      setLocal(now.getTime())
      const midnight = new Date(now).setHours(24, 0, 0, 0)
      timer = setTimeout(sync, midnight - now.getTime())
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  const date = local === undefined ? whenny(initialTime).inZone('UTC') : whenny(local)
  return <DatePlayground date={date} />
}
