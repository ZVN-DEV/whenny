'use client'

import { Component, createRef } from 'react'
import type { whenny } from 'whenny'

export const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
export type Size = typeof sizes[number]
type Props = { date: ReturnType<typeof whenny>; size: Size | 'weekday' }

function display({ date, size }: Props) {
  return size === 'weekday' ? date.format('dddd') : date[size]
}

// Identify glyphs by their job, not by a position in the whole string.
// The 1 in the day must never turn into a 1 in the year or month.
function words(output: string, size: Props['size']) {
  if (size === 'weekday') return [{ role: 'weekday', text: output }]
  if (size === 'xs') {
    const dayStart = output.indexOf('/') + 1
    return [{ role: 'numeric', text: output.slice(0, dayStart) }, { role: 'day', text: output.slice(dayStart) }]
  }
  const roles = size === 'xl' ? ['weekday', 'month', 'day', 'year'] : ['month', 'day', 'year']
  return output.split(' ').map((text, i) => ({ role: roles[i], text }))
}

type Glyph = { x: number; y: number; width: number; height: number }

function positions(stage: HTMLElement) {
  const bounds = stage.getBoundingClientRect()
  const letters = new Map<string, Glyph & { element: HTMLElement; opacity: string }>()
  for (const element of Array.from(stage.querySelectorAll<HTMLElement>('time [data-letter]'))) {
    const rect = element.getBoundingClientRect()
    letters.set(element.dataset.letter!, {
      element, x: rect.left - bounds.left, y: rect.top - bounds.top,
      width: rect.width, height: rect.height, opacity: getComputedStyle(element).opacity,
    })
  }
  return letters
}

type Snapshot = ReturnType<typeof positions>

function transform(from: Glyph, to: Glyph) {
  return `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})`
}

// When the day changes lines, open a lane between the month and year.
// A direct diagonal path would send the digits through both lines of type.
function transit(id: string, old: Glyph, next: Glyph, height: number) {
  const h = Math.min(height * .29, (old.height + next.height) / 2)
  const w = h * (old.width / old.height + next.width / next.height) / 2
  const center = (old.x + next.x) / 2 + (old.width + next.width - 2 * w) / 4
  const x = id.startsWith('day') ? center + h * .28 : center
  const y = id.startsWith('month') ? 0 : id.startsWith('year') ? height - h : (height - h) / 2
  return transform({ x, y, width: w, height: h }, next)
}

// Capture the visible positions even when a drag interrupts a transition.
export class DateType extends Component<Props, {}, Snapshot | null> {
  private stage = createRef<HTMLDivElement>()
  private type = createRef<HTMLTimeElement>()
  private exits = createRef<HTMLDivElement>()
  private observer?: ResizeObserver

  private fit = () => {
    const stage = this.stage.current
    const type = this.type.current
    if (!stage || !type || !stage.clientWidth) return
    const { width, height } = type.getBoundingClientRect()
    if (!width || !height) return
    const factor = Math.min(stage.clientWidth / width, stage.clientHeight / height)
    const fontSize = parseFloat(getComputedStyle(type).fontSize)
    type.style.fontSize = Math.floor(fontSize * factor * 10) / 10 + 'px'
  }

  componentDidMount() {
    this.fit()
    this.observer = new ResizeObserver(this.fit)
    this.observer.observe(this.stage.current!)
    document.fonts.ready.then(this.fit)
  }

  componentWillUnmount() {
    this.observer?.disconnect()
  }

  getSnapshotBeforeUpdate(prev: Props) {
    if (display(prev) === display(this.props) || matchMedia('(prefers-reduced-motion: reduce)').matches) return null
    return positions(this.stage.current!)
  }

  componentDidUpdate(prev: Props, _state: unknown, before: Snapshot | null) {
    if (prev.size === this.props.size && prev.date.sortable === this.props.date.sortable) return
    const stage = this.stage.current!
    const exits = this.exits.current!
    exits.replaceChildren()
    stage.getAnimations({ subtree: true }).forEach(animation => animation.cancel())
    this.fit()
    if (!before) return

    const after = positions(stage)
    const easing = 'cubic-bezier(.22,.72,.2,1)'
    const split = (letters: Snapshot) => {
      const month = letters.get('month0')
      const day = letters.get('day0')
      return month && day && Math.abs(month.y - day.y) > day.height / 2
    }
    const wrap = Boolean(split(before)) !== Boolean(split(after))
    const delay = Array.from(before.keys()).some(key => !after.has(key)) ? 90 : 0
    const height = stage.clientHeight
    let added = 0
    for (const [id, next] of Array.from(after)) {
      const old = before.get(id)
      if (old) {
        next.element.animate([
          { transform: transform(old, next), opacity: old.opacity },
          ...(wrap ? [{ transform: transit(id, old, next, height) }] : []),
          { transform: 'none', opacity: 1 },
        ], { duration: 470, easing: wrap ? 'cubic-bezier(.35,.08,.18,1)' : easing, delay, fill: 'backwards' })
      } else {
        next.element.animate([
          { opacity: 0, transform: 'translateY(.11em)' },
          { opacity: 1, transform: 'none' },
        ], { duration: 260, delay: delay + (this.props.size === 'weekday' ? 95 : 355) + added++ * 5, fill: 'backwards', easing })
      }
    }

    for (const [id, old] of Array.from(before)) {
      if (after.has(id)) continue
      const copy = document.createElement('span')
      copy.textContent = old.element.textContent
      copy.style.cssText = `left:${old.x}px;top:${old.y}px;font-size:${old.height}px`
      exits.dataset.size = prev.size
      exits.append(copy)
      const fade = copy.animate([
        { opacity: old.opacity }, { opacity: 0, transform: 'translateY(-.08em)' },
      ], { duration: 135, easing, fill: 'forwards' })
      fade.onfinish = () => copy.remove()
    }
  }

  render() {
    const { date, size } = this.props
    const output = display(this.props)

    return (
      <div className="type-stage" ref={this.stage}>
        <time ref={this.type} dateTime={date.sortable} aria-label={output} data-size={size}>
          {words(output, size).map(({ role, text }, i) => (
            <span key={role} className={'part ' + role} aria-hidden="true">
              {i > 0 && size !== 'xs' && <span className="space"> </span>}
              {Array.from(text, (char, j) => {
                // A comma after an ordinal arrives with the suffix.
                const id = size === 'weekday'
                  ? role + (text.length - j) + char
                  : role + j + (char === ',' ? ',' : '')
                return <span key={id} data-letter={id}>{char}</span>
              })}
            </span>
          ))}
        </time>
        <div ref={this.exits} className="exits" aria-hidden="true" />
      </div>
    )
  }
}
