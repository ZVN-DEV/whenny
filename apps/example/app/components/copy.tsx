'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { trackCopy } from '@/lib/little-friend'

export function CopyButton({ text, className, children }: {
  text: string
  className?: string
  children?: React.ReactNode
}) {
  const [status, setStatus] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      trackCopy(text)
      setStatus('Copied')
    } catch {
      setStatus('Select the text to copy')
    }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus(''), 2000)
  }

  const Icon = !status ? Copy : status === 'Copied' ? Check : X
  return (
    <button className={'copy-action ' + (className || '')} onClick={copy} aria-label={children ? 'Copy ' + text : 'Copy code'}>
      {children}
      <Icon size={18} strokeWidth={2.2} aria-hidden="true" />
      <span role="status">{status}</span>
    </button>
  )
}
