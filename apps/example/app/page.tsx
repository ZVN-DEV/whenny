'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { whenny } from 'whenny'
import { useRelativeTime } from 'whenny-react'
import { trackCopy } from '@/lib/little-friend'
import { SiteHeader } from './components/site-header'
import { SiteFooter } from './components/site-footer'

// Fade-in animation wrapper
function FadeIn({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(timer)
  }, [delay])

  return (
    <div className={`transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
      {children}
    </div>
  )
}

// Copy button component
function CopyButton({ text, className = '' }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      onClick={handleCopy}
      className={`transition-all ${className}`}
      title="Click to copy"
    >
      {copied ? (
        <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      ) : (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )}
    </button>
  )
}

// Copyable command block
function CommandBlock({ command, variant = 'dark' }: { command: string; variant?: 'dark' | 'light' }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(command)
    trackCopy(command)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const isDark = variant === 'dark'

  return (
    <button
      onClick={handleCopy}
      className={`group relative px-4 py-3 rounded-lg text-sm font-mono flex items-center justify-between gap-3 transition-colors ${
        isDark
          ? 'bg-slate-900 text-slate-100 hover:bg-slate-800'
          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
      }`}
    >
      <span>{command}</span>
      <span className={`transition-all ${copied ? 'text-green-400' : isDark ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-600'}`}>
        {copied ? (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        )}
      </span>
    </button>
  )
}

export default function HomePage() {
  const now = new Date()
  const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000)
  const liveTime = useRelativeTime(fiveMinutesAgo)

  return (
    <main className="min-h-screen bg-white">
      <SiteHeader />

      {/* Hero */}
      <section className="py-16 sm:py-24">
        <div className="frame">
          <FadeIn>
            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900">
              Dates that just work.
            </h1>
            <p className="text-lg text-slate-900 mt-4">
              Built for AI. Built for humans. Own your code.
            </p>
          </FadeIn>

          <FadeIn delay={100}>
            <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:items-end">
              <p className="text-base text-slate-600">
                Stop fighting timezones. Stop memorizing format tokens. Pull only the functions you need directly into your codebase, with zero dependencies and the same moment on server and client.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 lg:justify-end">
                <CommandBlock command="npx create-whenny" variant="dark" />
                <CommandBlock command="npm install whenny" variant="light" />
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Shorthand Styles */}
      <HomeSection
        tone="muted"
        title="Size up your dates."
        intro="Like Tailwind for dates: simple properties, consistent output. No format strings to remember."
      >
        <FadeIn>
          <div className="bg-slate-900 rounded-lg p-6">
            <pre className="text-sm leading-relaxed overflow-x-auto">
              <code className="text-slate-300">
                <span className="text-blue-400">whenny</span>(date).<span className="text-green-400">xs</span>       <span className="text-slate-500">// "{whenny(now).xs}"</span>{'\n'}
                <span className="text-blue-400">whenny</span>(date).<span className="text-green-400">sm</span>       <span className="text-slate-500">// "{whenny(now).sm}"</span>{'\n'}
                <span className="text-blue-400">whenny</span>(date).<span className="text-green-400">md</span>       <span className="text-slate-500">// "{whenny(now).md}"</span>{'\n'}
                <span className="text-blue-400">whenny</span>(date).<span className="text-green-400">lg</span>       <span className="text-slate-500">// "{whenny(now).lg}"</span>{'\n'}
                <span className="text-blue-400">whenny</span>(date).<span className="text-green-400">xl</span>       <span className="text-slate-500">// "{whenny(now).xl}"</span>{'\n'}
                {'\n'}
                <span className="text-blue-400">whenny</span>(date).<span className="text-yellow-400">clock</span>    <span className="text-slate-500">// "{whenny(now).clock}"</span>{'\n'}
                <span className="text-blue-400">whenny</span>(date).<span className="text-yellow-400">sortable</span> <span className="text-slate-500">// "{whenny(now).sortable}"</span>
              </code>
            </pre>
          </div>
        </FadeIn>

        <FadeIn delay={100}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            <StyleDemo label=".xs" value={whenny(now).xs} />
            <StyleDemo label=".sm" value={whenny(now).sm} />
            <StyleDemo label=".md" value={whenny(now).md} />
            <StyleDemo label=".lg" value={whenny(now).lg} />
          </div>
        </FadeIn>
      </HomeSection>

      {/* Why Whenny Grid */}
      <HomeSection title="Why Whenny?">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FadeIn delay={50}>
            <FeatureCard
              title="AI-First Design"
              description="Clean, predictable API optimized for AI code generation. Every function does one thing well."
            />
          </FadeIn>
          <FadeIn delay={100}>
            <FeatureCard
              title="Own Your Code"
              description="shadcn-style install. Pull functions directly into your codebase. No dependency lock-in."
            />
          </FadeIn>
          <FadeIn delay={150}>
            <FeatureCard
              title="Server/Client Sync"
              description="Transfer Protocol preserves timezone context. One point in time, displayed correctly everywhere."
            />
          </FadeIn>
          <FadeIn delay={200}>
            <FeatureCard
              title="Size-Based Styles"
              description="Format dates like sizing: .xs .sm .md .lg .xl. Consistent output, zero thinking."
            />
          </FadeIn>
          <FadeIn delay={250}>
            <FeatureCard
              title="Smart Defaults"
              description="Context-aware formatting. 'just now', '5 min ago', 'Yesterday at 3pm', automatically."
            />
          </FadeIn>
          <FadeIn delay={300}>
            <FeatureCard
              title="MCP Server"
              description="Expose all functions to AI assistants. Let AI pick the right date utilities for you."
            />
          </FadeIn>
        </div>
      </HomeSection>

      {/* Quick Examples */}
      <HomeSection
        tone="muted"
        title="Dead Simple API"
        intro="Every function is predictable. Every output is useful."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FadeIn delay={50}>
            <QuickExample
              title="Smart Formatting"
              code={`whenny(date).smart()`}
              outputs={[
                { input: 'now', output: 'just now' },
                { input: '5m ago', output: '5 minutes ago' },
                { input: 'yesterday', output: 'Yesterday at 3:45 PM' },
              ]}
            />
          </FadeIn>

          <FadeIn delay={100}>
            <QuickExample
              title="Duration"
              code={`duration(seconds)`}
              outputs={[
                { input: '3661', output: '1h 1m 1s' },
                { input: '.timer()', output: '01:01:01' },
                { input: '.human()', output: 'about 1 hour' },
              ]}
            />
          </FadeIn>

          <FadeIn delay={150}>
            <QuickExample
              title="Business Days"
              code={`calendar.addBusinessDays(date, 5)`}
              outputs={[
                { input: 'Mon + 5', output: 'Next Monday' },
                { input: 'isBusinessDay', output: 'true/false' },
                { input: 'nextBusinessDay', output: 'Next working day' },
              ]}
            />
          </FadeIn>

          <FadeIn delay={200}>
            <QuickExample
              title="React Hooks"
              code={`useRelativeTime(date)`}
              outputs={[
                { input: 'auto-updates', output: liveTime },
                { input: 'useCountdown', output: '3d 5h 30m 15s' },
              ]}
              live
            />
          </FadeIn>
        </div>
      </HomeSection>

      {/* shadcn-style Install */}
      <HomeSection
        title="Pull only what you need."
        intro="Like shadcn/ui: copy code directly into your project. Full ownership, full control."
      >
        <FadeIn>
          <div className="bg-slate-900 rounded-lg p-6">
            <div className="space-y-2">
              <p className="text-slate-400 text-sm mb-3"># Initialize whenny in your project</p>
              <CopyableLine command="npx create-whenny" />

              <p className="text-slate-400 text-sm mt-4 mb-3"># Add only the modules you need</p>
              <CopyableLine command="npx create-whenny add relative" />
              <CopyableLine command="npx create-whenny add smart calendar" />
              <CopyableLine command="npx create-whenny add duration" />

              <p className="text-slate-400 text-sm mt-4 mb-3"># Or grab everything</p>
              <CopyableLine command="npx create-whenny add all" />
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={100}>
          <p className="text-sm text-slate-600 mt-6 mb-3">Click any module to copy its install command:</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <ModuleChip name="core" />
            <ModuleChip name="relative" />
            <ModuleChip name="smart" />
            <ModuleChip name="duration" />
            <ModuleChip name="calendar" />
            <ModuleChip name="timezone" />
            <ModuleChip name="transfer" />
            <ModuleChip name="react" />
          </div>
        </FadeIn>
      </HomeSection>

      {/* Server/Client Sync */}
      <HomeSection
        tone="muted"
        title="Server and client, finally in sync."
        intro="The Transfer Protocol carries timezone context across the wire. Store UTC, display local. Automatically."
      >
        <FadeIn>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <p className="text-sm font-medium text-slate-900 mb-3">Server</p>
              <pre className="text-sm text-slate-700 overflow-x-auto">
{`// Store UTC, preserve origin
const payload = createTransfer(date, {
  timezone: 'America/New_York'
})
// { iso, originZone, originOffset }`}
              </pre>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <p className="text-sm font-medium text-blue-700 mb-3">Client</p>
              <pre className="text-sm text-slate-700 overflow-x-auto">
{`// Display in user's local time
const event = fromTransfer(payload)
whenny(event.date).smart()
// "3:00 PM" (auto-converted)`}
              </pre>
            </div>
          </div>
        </FadeIn>
      </HomeSection>

      {/* CTA */}
      <HomeSection
        title="Ready to simplify dates?"
        intro="Start with the CLI or install the package. Your choice."
      >
        <FadeIn>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link href="/docs" data-lf="cta.docs" className="px-6 py-3 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-700 transition-colors text-base text-center">
              Read the Docs
            </Link>
            <Link href="/demo" data-lf="cta.demo" className="px-6 py-3 bg-white text-slate-900 border border-slate-200 rounded-lg font-medium hover:bg-slate-50 transition-colors text-base text-center">
              Try the Demo
            </Link>
          </div>
        </FadeIn>
      </HomeSection>

      <SiteFooter />
    </main>
  )
}

// One layout for every home section: heading and intro on the left, content on the right.
function HomeSection({ title, intro, tone, children }: {
  title: string
  intro?: string
  tone?: 'muted'
  children: React.ReactNode
}) {
  return (
    <section className={`py-16 sm:py-24 ${tone === 'muted' ? 'bg-slate-50' : 'bg-white'}`}>
      <div className="frame grid gap-8 lg:grid-cols-3 lg:gap-16">
        <FadeIn>
          <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
          {intro && <p className="text-base text-slate-600 mt-3">{intro}</p>}
        </FadeIn>
        <div className="lg:col-span-2 min-w-0">{children}</div>
      </div>
    </section>
  )
}

function StyleDemo({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-3">
      <code className="text-blue-600 text-sm font-mono">{label}</code>
      <p className="text-slate-900 font-medium mt-1 text-sm truncate">{value}</p>
    </div>
  )
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="h-full bg-white rounded-lg border border-slate-200 p-6">
      <h3 className="font-semibold text-slate-900 mb-2 text-base">{title}</h3>
      <p className="text-sm text-slate-600">{description}</p>
    </div>
  )
}

function QuickExample({ title, code, outputs, live }: {
  title: string
  code: string
  outputs: { input: string; output: string }[]
  live?: boolean
}) {
  return (
    <div className="h-full bg-white rounded-lg border border-slate-200 p-6">
      <div className="flex items-center gap-2 mb-3">
        <h3 className="font-semibold text-slate-900 text-base">{title}</h3>
        {live && <span className="text-sm font-medium text-green-700">Live</span>}
      </div>
      <code className="text-sm text-blue-600 font-mono block mb-3">{code}</code>
      <div className="space-y-1">
        {outputs.map((o, i) => (
          <div key={i} className="flex justify-between gap-4 text-sm">
            <span className="text-slate-500">{o.input}</span>
            <span className="text-slate-900 font-medium">{o.output}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ModuleChip({ name }: { name: string }) {
  const [copied, setCopied] = useState(false)
  const command = `npx whenny add ${name}`

  const handleCopy = async () => {
    await navigator.clipboard.writeText(command)
    trackCopy(command)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      onClick={handleCopy}
      className={`group px-3 py-2 rounded-lg border text-center transition-colors ${
        copied
          ? 'bg-green-50 border-green-300 text-green-700'
          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
      }`}
      title={`Copy: ${command}`}
    >
      <code className={`text-sm font-mono ${copied ? 'text-green-700' : 'text-slate-700'}`}>
        {copied ? 'Copied' : name}
      </code>
    </button>
  )
}

function CopyableLine({ command }: { command: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(command)
    trackCopy(command)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      onClick={handleCopy}
      className="group w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors text-left"
    >
      <code className="text-sm text-green-400 truncate mr-2">{command}</code>
      <span className={`flex-shrink-0 transition-all ${copied ? 'text-green-400' : 'text-slate-600 group-hover:text-slate-400'}`}>
        {copied ? (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        )}
      </span>
    </button>
  )
}
