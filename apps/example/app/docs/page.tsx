'use client'

import { useState } from 'react'
import Link from 'next/link'
import { whenny } from 'whenny'
import { DatePlayground } from '../components/date-playground'
import { CopyButton } from '../components/copy'

type Section = 'installation' | 'upgrading' | 'quickstart' | 'core' | 'formatting' | 'relative' | 'smart' | 'compare' | 'duration' | 'timezone' | 'calendar' | 'natural' | 'server' | 'react' | 'config' | 'cli'

// Simple copyable code block - no syntax highlighting
function CodeBlock({ children, title }: { children: string; title?: string }) {
  return (
    <div className="doc-code">
      {title && (
        <div className="px-4 py-2 border-b border-slate-200">
          <span className="text-xs font-medium text-slate-400">{title}</span>
        </div>
      )}
      <div className="flex items-start">
        <pre className="flex-1 min-w-0 p-4 overflow-x-auto text-sm leading-relaxed" tabIndex={0}>
          <code className="font-mono whitespace-pre">{children}</code>
        </pre>
        <CopyButton text={children} className="copy-code" />
      </div>
    </div>
  )
}

// All sections are available from the compact topic selector.
const navItems: { section: Section; label: string }[] = [
  { section: 'installation', label: 'Install' },
  { section: 'upgrading', label: 'Upgrading' },
  { section: 'quickstart', label: 'Quick Start' },
  { section: 'core', label: 'whenny()' },
  { section: 'formatting', label: 'Formatting' },
  { section: 'relative', label: 'Relative' },
  { section: 'smart', label: 'Smart' },
  { section: 'compare', label: 'Compare' },
  { section: 'duration', label: 'Duration' },
  { section: 'timezone', label: 'Timezones' },
  { section: 'calendar', label: 'Calendar' },
  { section: 'natural', label: 'Natural' },
  { section: 'server', label: 'Server' },
  { section: 'react', label: 'React' },
  { section: 'config', label: 'Config' },
  { section: 'cli', label: 'CLI' },
]

export default function DocsPage() {
  const [activeSection, select] = useState<Section>('installation')

  function setActiveSection(section: Section) {
    select(section)
    window.scrollTo(0, 0)
  }

  return (
    <main className="inner docs min-h-screen">
      <label className="topics lg:hidden">
        Docs
        <select
          value={activeSection}
          onChange={event => setActiveSection(event.target.value as Section)}
        >
          {navItems.map(item => <option key={item.section} value={item.section}>{item.label}</option>)}
        </select>
      </label>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex gap-12">
          {/* Sidebar - Desktop only */}
          <nav className="w-56 flex-shrink-0 hidden lg:block">
            <div className="sticky top-4 max-h-[calc(100vh-32px)] overflow-y-auto space-y-1">
              <NavSection title="Getting Started">
                <NavItem section="installation" active={activeSection} onClick={setActiveSection}>Installation</NavItem>
                <NavItem section="upgrading" active={activeSection} onClick={setActiveSection}>Upgrading</NavItem>
                <NavItem section="quickstart" active={activeSection} onClick={setActiveSection}>Quick Start</NavItem>
              </NavSection>
              <NavSection title="Core API">
                <NavItem section="core" active={activeSection} onClick={setActiveSection}>whenny()</NavItem>
                <NavItem section="formatting" active={activeSection} onClick={setActiveSection}>Formatting</NavItem>
                <NavItem section="relative" active={activeSection} onClick={setActiveSection}>Relative Time</NavItem>
                <NavItem section="smart" active={activeSection} onClick={setActiveSection}>Smart Formatting</NavItem>
                <NavItem section="compare" active={activeSection} onClick={setActiveSection}>Comparison</NavItem>
                <NavItem section="duration" active={activeSection} onClick={setActiveSection}>Duration</NavItem>
              </NavSection>
              <NavSection title="Advanced">
                <NavItem section="timezone" active={activeSection} onClick={setActiveSection}>Timezones</NavItem>
                <NavItem section="calendar" active={activeSection} onClick={setActiveSection}>Calendar</NavItem>
                <NavItem section="natural" active={activeSection} onClick={setActiveSection}>Natural Language</NavItem>
              </NavSection>
              <NavSection title="Integrations">
                <NavItem section="server" active={activeSection} onClick={setActiveSection}>Server</NavItem>
                <NavItem section="react" active={activeSection} onClick={setActiveSection}>React Hooks</NavItem>
              </NavSection>
              <NavSection title="Configuration">
                <NavItem section="config" active={activeSection} onClick={setActiveSection}>Config</NavItem>
                <NavItem section="cli" active={activeSection} onClick={setActiveSection}>CLI</NavItem>
              </NavSection>
            </div>
          </nav>

          {/* Content */}
          <div className="flex-1 min-w-0 max-w-2xl">
            {activeSection === 'installation' && <InstallationSection />}
            {activeSection === 'upgrading' && <UpgradingSection />}
            {activeSection === 'quickstart' && <QuickStartSection />}
            {activeSection === 'core' && <CoreSection />}
            {activeSection === 'formatting' && <FormattingSection />}
            {activeSection === 'relative' && <RelativeSection />}
            {activeSection === 'smart' && <SmartSection />}
            {activeSection === 'compare' && <CompareSection />}
            {activeSection === 'duration' && <DurationSection />}
            {activeSection === 'timezone' && <TimezoneSection />}
            {activeSection === 'calendar' && <CalendarSection />}
            {activeSection === 'natural' && <NaturalSection />}
            {activeSection === 'server' && <ServerSection />}
            {activeSection === 'react' && <ReactSection />}
            {activeSection === 'config' && <ConfigSection />}
            {activeSection === 'cli' && <CLISection />}
          </div>
        </div>
      </div>
    </main>
  )
}

function NavSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="py-3">
      <h3 className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-2">{title}</h3>
      <div className="space-y-0.5">{children}</div>
    </div>
  )
}

function NavItem({ section, active, onClick, children }: { section: Section; active: Section; onClick: (s: Section) => void; children: React.ReactNode }) {
  const isActive = section === active
  return (
    <button
      onClick={() => onClick(section)}
      aria-current={isActive ? 'page' : undefined}
      className="block w-full text-left py-1"
    >
      {children}
    </button>
  )
}

function DocSection({ title, children, cli }: { title: string; children: React.ReactNode; cli?: string }) {
  return (
    <div>
      <div className="flex flex-wrap gap-4 items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        {cli && (
          <code className="text-sm font-mono">
            npx create-whenny add {cli}
          </code>
        )}
      </div>
      {children}
    </div>
  )
}

function InstallationSection() {
  const [selectedModules, setSelectedModules] = useState<string[]>(['relative', 'smart'])

  const modules = [
    { name: 'core', description: 'Core whenny() function (always included)', required: true },
    { name: 'relative', description: 'Relative time formatting ("5 minutes ago")' },
    { name: 'smart', description: 'Context-aware smart formatting' },
    { name: 'compare', description: 'Date comparison and distance calculations' },
    { name: 'duration', description: 'Duration formatting ("2h 30m")' },
    { name: 'timezone', description: 'Timezone utilities and conversions' },
    { name: 'calendar', description: 'Calendar helpers (isToday, isWeekend, etc.)' },
    { name: 'transfer', description: 'Server/browser transfer protocol' },
    { name: 'natural', description: 'Natural language date parsing' },
    { name: 'react', description: 'React hooks (useRelativeTime, useCountdown)' },
    { name: 'constants', description: 'Time zones, format patterns and constants' },
  ]

  const toggleModule = (name: string) => {
    if (name === 'core') return // Can't toggle core
    setSelectedModules(prev =>
      prev.includes(name)
        ? prev.filter(m => m !== name)
        : [...prev, name]
    )
  }

  const selectAll = () => {
    setSelectedModules(modules.filter(m => !m.required).map(m => m.name))
  }

  const selectNone = () => {
    setSelectedModules([])
  }

  const addCommand = selectedModules.length === modules.length - 1
    ? 'npx create-whenny add all'
    : `npx create-whenny add ${selectedModules.join(' ')}`

  return (
    <DocSection title="Installation">
      <p className="text-slate-600 mb-6">Install the package or copy the source into your project.</p>

      <h2>Install from npm</h2>
      <CodeBlock>{`npm install whenny`}</CodeBlock>
      <CodeBlock>{`import { whenny, compare, duration, calendar } from 'whenny'`}</CodeBlock>
      <p>For React hooks, also install <code>whenny-react</code>.</p>
      <CodeBlock>{`npm install whenny-react`}</CodeBlock>
      <CodeBlock>{`import { useRelativeTime, useCountdown } from 'whenny-react'`}</CodeBlock>

      <div className="install-builder">
        <h2 className="text-lg font-medium text-blue-900 mb-2">Copy the source with the CLI</h2>
        <p className="text-sm text-blue-700 mb-4">The CLI copies editable templates. The current source includes business calendars in both versions. Use the npm package for the full chainable API and custom smart callbacks.</p>

        {/* Step 1: Init */}
        <div className="mb-4">
          <p className="text-xs font-medium text-blue-800 mb-2">Step 1: Initialize</p>
          <CopyButton className="doc-command" text="npx create-whenny init --minimal">
            <code>npx create-whenny init --minimal</code>
          </CopyButton>
        </div>

        {/* Step 2: Select modules */}
        <div className="mb-4">
          <div className="flex items-center justify-between flex-wrap gap-1 mb-2">
            <p className="text-xs font-medium text-blue-800">Step 2: Select modules</p>
            <div className="flex gap-2">
              <button onClick={selectAll} className="py-2 text-sm text-blue-600 hover:underline">Select all</button>
              <span className="text-blue-300">|</span>
              <button onClick={selectNone} className="py-2 text-sm text-blue-600 hover:underline">Clear</button>
            </div>
          </div>
          <div className="module-list">
            {modules.map(mod => (
              <button
                key={mod.name}
                onClick={() => toggleModule(mod.name)}
                disabled={mod.required}
                aria-pressed={mod.required || selectedModules.includes(mod.name)}
                className="module"
                title={mod.description}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                    mod.required || selectedModules.includes(mod.name)
                      ? 'bg-blue-600 border-blue-600'
                      : 'border-slate-300'
                  }`}>
                    {(mod.required || selectedModules.includes(mod.name)) && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <code className="text-xs font-mono text-slate-700">{mod.name}</code>
                </div>
                <p className="mt-1 text-xs text-slate-500 leading-tight">{mod.description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Generated command */}
        {selectedModules.length > 0 && <div>
          <p className="text-xs font-medium text-blue-800 mb-2">Step 3: Run this command</p>
          <CopyButton className="doc-command" text={addCommand}>
            <code>{addCommand}</code>
          </CopyButton>
        </div>}
      </div>
    </DocSection>
  )
}

function UpgradingSection() {
  return (
    <DocSection title="Upgrading">
      <p className="text-slate-600 mb-6">How to upgrade Whenny to the latest version.</p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">npm package users</h2>
      <CodeBlock>{`npm install whenny@latest whenny-react@latest`}</CodeBlock>
      <p className="text-slate-600 mb-6">This installs the latest versions published to npm. Check your installed versions with <code>npm ls whenny whenny-react</code>.</p>

      <h2>Server rendering in the next release</h2>
      <p>When the viewer’s time zone is missing, <code>whenny(date).smart()</code> will use the server fallback, ISO by default. Pass <code>{'{ for: viewerZone }'}</code> or set the zone once with <code>whenny.context()</code>.</p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">shadcn-style users</h2>
      <p className="text-slate-600 mb-4">Since you own the code, updating is a bit more involved. The CLI helps you manage it.</p>

      <h3 className="text-base font-medium text-slate-800 mt-6 mb-2">See what changed</h3>
      <CodeBlock>{`# Diff individual modules against the latest version
npx create-whenny diff smart
npx create-whenny diff relative`}</CodeBlock>

      <h3 className="text-base font-medium text-slate-800 mt-6 mb-2">Update modules</h3>
      <CodeBlock>{`# Update all modules (auto-updates unchanged, prompts for customized)
npx create-whenny update all

# Update specific modules
npx create-whenny update smart relative

# Force update (overwrites customizations)
npx create-whenny update all --force`}</CodeBlock>

      <p className="text-slate-600 mt-4 mb-6">
        The update command tracks which modules you&apos;ve customized. If a module is unchanged from the original,
        it updates automatically. If you&apos;ve made changes, it shows a diff and asks before overwriting.
      </p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">In the 1.1.0 source tree</h2>
      <ul className="space-y-2 text-slate-600 mb-6">
        <li className="flex items-start gap-2">
          <span className="text-blue-700 mt-0.5">+</span>
          <span>4 new locales (pt, it, ko, ar)</span>
        </li>
        <li className="flex items-start gap-2">
          <span className="text-blue-700 mt-0.5">+</span>
          <span>Temporal API support</span>
        </li>
        <li className="flex items-start gap-2">
          <span className="text-blue-700 mt-0.5">+</span>
          <span>Faster formatting (Intl.DateTimeFormat caching)</span>
        </li>
        <li className="flex items-start gap-2">
          <span className="text-blue-700 mt-0.5">+</span>
          <span>Minified builds</span>
        </li>
        <li className="flex items-start gap-2">
          <span className="text-blue-700 mt-0.5">+</span>
          <span>MCP tool parameter validation</span>
        </li>
      </ul>
    </DocSection>
  )
}

function QuickStartSection() {
  return (
    <DocSection title="Quick Start" cli="core">
      <p className="text-slate-600 mb-6">Get up and running in minutes.</p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Datewind Styles (Recommended)</h2>
      <CodeBlock>{`import { whenny } from 'whenny'

// Datewind - like Tailwind for dates
const date = new Date(2024, 0, 15, 15, 45)

whenny(date).xs        // "1/15"
whenny(date).sm        // "Jan 15"
whenny(date).md        // "Jan 15, 2024"
whenny(date).lg        // "January 15th, 2024"
whenny(date).xl        // "Monday, January 15th, 2024"

// Utility formats
whenny(date).clock     // "3:45 PM"
whenny(date).sortable  // "2024-01-15"
whenny(date).log       // "2024-01-15 15:45:00"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Smart & Relative</h2>
      <CodeBlock>{`// Smart formatting - picks the best format automatically
whenny(new Date()).smart()           // "just now"
whenny(fiveMinutesAgo).smart()       // "5 minutes ago"
whenny(yesterday).smart()            // "Yesterday at 3:45 PM"
whenny(lastWeek).smart()             // "Monday at 9:00 AM"

// Relative time
whenny(date).relative()              // "5 minutes ago"
whenny(futureDate).relative()        // "in 3 days"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Custom Patterns</h2>
      <CodeBlock>{`// Moment.js-style patterns when you need them
whenny(date).format('YYYY-MM-DD')          // "2024-01-15"
whenny(date).format('dddd, MMMM Do')       // "Monday, January 15th"
whenny(date).format('h:mm A')              // "3:45 PM"
whenny(date).format('[Today is] dddd')     // "Today is Monday"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">React Hooks</h2>
      <CodeBlock>{`import { useRelativeTime, useCountdown } from 'whenny-react'

function Comment({ createdAt }) {
  // Auto-updates every minute
  const timeAgo = useRelativeTime(createdAt)
  return <span>{timeAgo}</span>
}

function Timer({ deadline }) {
  const { days, hours, minutes, seconds } = useCountdown(deadline)
  return <span>{days}d {hours}h {minutes}m {seconds}s</span>
}`}</CodeBlock>
    </DocSection>
  )
}

function CoreSection() {
  return (
    <DocSection title="The whenny() Function" cli="core">
      <p className="text-slate-600 mb-6">
        The <code className="bg-slate-100 px-1.5 py-0.5 rounded text-sm font-mono">whenny()</code> function is your entry point for all date operations.
      </p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Creating Instances</h2>
      <CodeBlock>{`import { whenny, now, utcNow, localNow, inZone } from 'whenny'

// From various inputs
whenny(new Date())                    // From Date object
whenny('2024-01-15T10:30:00Z')        // From ISO string
whenny(1705312200000)                 // From Unix timestamp (ms)
whenny('2024-01-15')                  // From date string

// Current time helpers
now()                                 // Current time
utcNow()                              // Current UTC time
localNow()                            // Current local time
inZone('America/New_York')            // Current time in specific zone`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Style Properties</h2>
      <CodeBlock>{`const date = whenny('2024-01-15T15:30:00Z').inZone('UTC')

// T-shirt sizes (configurable)
date.xs         // "1/15"
date.sm         // "Jan 15"
date.md         // "Jan 15, 2024"
date.lg         // "January 15th, 2024"
date.xl         // "Monday, January 15th, 2024"

// Utility formats
date.clock      // "3:30 PM"
date.sortable   // "2024-01-15"
date.log        // "2024-01-15 15:30:00"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Formatting Methods</h2>
      <CodeBlock>{`const date = whenny('2024-01-15T15:30:00Z').inZone('UTC')

date.smart()                          // Context-aware format
date.relative()                       // Relative to now
date.short()                          // "Jan 15"
date.long()                           // "January 15, 2024"
date.time()                           // "3:30 PM"
date.datetime()                       // "Jan 15, 3:30 PM"
date.iso()                            // ISO 8601 format
date.format('dddd, MMMM Do')          // Custom pattern`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Timezone Methods</h2>
      <CodeBlock>{`const date = whenny('2024-01-15T15:30:00Z')

date.inZone('America/New_York')       // Convert to timezone
date.zone                             // Get current timezone
date.offset                           // Get offset in minutes
date.transfer()                       // Create transfer payload`}</CodeBlock>
    </DocSection>
  )
}

function FormattingSection() {
  return (
    <DocSection title="Formatting">
      <p className="text-slate-600 mb-6">
        Format dates using style properties, pattern syntax, or presets.
      </p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Style Properties (Recommended)</h2>
      <p className="text-slate-600 mb-3">
        Pick a size to format the sample date below. You can set your own formats in the config.
      </p>
      <DatePlayground date={whenny('2024-01-15T15:30:00Z').inZone('UTC')} />
      <CodeBlock>{`const date = whenny('2024-01-15T15:30:00Z').inZone('UTC')

// T-shirt sizes - no format strings needed
date.xs         // "1/15"
date.sm         // "Jan 15"
date.md         // "Jan 15, 2024"
date.lg         // "January 15th, 2024"
date.xl         // "Monday, January 15th, 2024"

// Utility formats
date.clock      // "3:30 PM"
date.sortable   // "2024-01-15"
date.log        // "2024-01-15 15:30:00"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Customize Styles</h2>
      <CodeBlock>{`import { configure } from 'whenny'

// Configure your styles once
configure({
  styles: {
    xs: 'D/M',
    sm: 'D MMM',
    md: 'D MMM YYYY',
    lg: 'Do MMMM, YYYY',
    xl: 'dddd, Do MMMM, YYYY',
    time: 'HH:mm',
  }
})

// Use everywhere
whenny(date).md  // "15 Jan 2024"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Pattern Syntax (Moment.js-style)</h2>
      <CodeBlock>{`// Custom format patterns when you need them
date.format('YYYY-MM-DD')           // "2024-01-15"
date.format('dddd, MMMM Do')        // "Monday, January 15th"
date.format('h:mm A')               // "3:30 PM"
date.format('[Today is] dddd')      // "Today is Monday"
date.format('MMM Do, YYYY')         // "Jan 15th, 2024"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Presets</h2>
      <CodeBlock>{`date.short()      // "Jan 15"
date.long()       // "January 15, 2024"
date.time()       // "3:30 PM"
date.datetime()   // "Jan 15, 3:30 PM"
date.iso()        // "2024-01-15T15:30:00.000Z"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Available Pattern Tokens</h2>
      <div className="overflow-x-auto my-4">
        <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-2 border-b border-slate-200 font-medium text-slate-700">Token</th>
              <th className="text-left px-4 py-2 border-b border-slate-200 font-medium text-slate-700">Output</th>
              <th className="text-left px-4 py-2 border-b border-slate-200 font-medium text-slate-700">Example</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-600">
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">YYYY</td><td className="px-4 py-2">Full year</td><td className="px-4 py-2">2024</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">YY</td><td className="px-4 py-2">2-digit year</td><td className="px-4 py-2">24</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">MMMM</td><td className="px-4 py-2">Full month name</td><td className="px-4 py-2">January</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">MMM</td><td className="px-4 py-2">Short month name</td><td className="px-4 py-2">Jan</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">MM</td><td className="px-4 py-2">Month (padded)</td><td className="px-4 py-2">01</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">M</td><td className="px-4 py-2">Month</td><td className="px-4 py-2">1</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">dddd</td><td className="px-4 py-2">Full weekday</td><td className="px-4 py-2">Wednesday</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">ddd</td><td className="px-4 py-2">Short weekday</td><td className="px-4 py-2">Wed</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">DD</td><td className="px-4 py-2">Day (padded)</td><td className="px-4 py-2">03</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">D</td><td className="px-4 py-2">Day</td><td className="px-4 py-2">3</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">Do</td><td className="px-4 py-2">Day with ordinal</td><td className="px-4 py-2">3rd</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">HH</td><td className="px-4 py-2">Hour 24h (padded)</td><td className="px-4 py-2">15</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">H</td><td className="px-4 py-2">Hour 24h</td><td className="px-4 py-2">15</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">hh</td><td className="px-4 py-2">Hour 12h (padded)</td><td className="px-4 py-2">03</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">h</td><td className="px-4 py-2">Hour 12h</td><td className="px-4 py-2">3</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">mm</td><td className="px-4 py-2">Minute (padded)</td><td className="px-4 py-2">30</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">ss</td><td className="px-4 py-2">Second (padded)</td><td className="px-4 py-2">45</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">A</td><td className="px-4 py-2">AM/PM uppercase</td><td className="px-4 py-2">PM</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">a</td><td className="px-4 py-2">am/pm lowercase</td><td className="px-4 py-2">pm</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">Z</td><td className="px-4 py-2">Timezone offset</td><td className="px-4 py-2">+05:30</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">[text]</td><td className="px-4 py-2">Escaped literal</td><td className="px-4 py-2">text</td></tr>
          </tbody>
        </table>
      </div>
    </DocSection>
  )
}

function RelativeSection() {
  return (
    <DocSection title="Relative Time" cli="relative">
      <p className="text-slate-600 mb-6">Display human-readable time distances like "5 minutes ago" or "in 3 days".</p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Basic Usage</h2>
      <CodeBlock>{`import { whenny, relative } from 'whenny'

// Using whenny instance
whenny(date).relative()               // "5 minutes ago"
whenny(futureDate).relative()         // "in 3 days"

// Direct function
relative(date)                        // "5 minutes ago"

// Relative to another date (not now)
whenny(date).from(otherDate)          // "3 days ago"`}</CodeBlock>
    </DocSection>
  )
}

function SmartSection() {
  return (
    <DocSection title="Smart Formatting">
      <p className="text-slate-600 mb-6">Context-aware formatting that automatically picks the best representation.</p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Basic Usage</h2>
      <CodeBlock>{`import { whenny, smart } from 'whenny'

// Using whenny instance
whenny(date).smart()

// Direct function
smart(date)

// With timezone context (required on server)
whenny(date).smart({ for: 'America/New_York' })`}</CodeBlock>

      <h2>Custom labels in the next release</h2>
      <p>Rules run in order. A number is a cutoff in seconds. A callback can read the local day, workweek and holidays. Its return value is displayed as written.</p>
      <CodeBlock>{`import { whenny } from 'whenny'

const shop = whenny.withConfig({
  defaultTimezone: 'America/New_York',
  calendar: { holidays: ['2026-02-09'] },
  smart: {
    futureBuckets: [
      { when: c => !c.isBusinessDay, show: c => 'Closed ' + c.format('ddd') },
      { within: 900, show: '[Starting soon]' },
      { within: 'tomorrow', show: '[Tomorrow at] h:mm A' },
      { older: true, show: 'ddd, MMM D' },
    ],
  },
})

const order = shop('2026-02-06T17:00Z')
order.add(3, 'days').smart({ from: order }) // "Closed Mon"
order.nextBusinessDay().sortable           // "2026-02-10"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Output Buckets</h2>
      <div className="overflow-x-auto my-4">
        <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-2 border-b border-slate-200 font-medium text-slate-700">When</th>
              <th className="text-left px-4 py-2 border-b border-slate-200 font-medium text-slate-700">Output</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-600">
            <tr><td className="px-4 py-2">Within last minute</td><td className="px-4 py-2">just now</td></tr>
            <tr><td className="px-4 py-2">Within last hour</td><td className="px-4 py-2">5 minutes ago</td></tr>
            <tr><td className="px-4 py-2">Today</td><td className="px-4 py-2">3:45 PM</td></tr>
            <tr><td className="px-4 py-2">Yesterday</td><td className="px-4 py-2">Yesterday at 3:45 PM</td></tr>
            <tr><td className="px-4 py-2">Within last week</td><td className="px-4 py-2">Tuesday at 3:45 PM</td></tr>
            <tr><td className="px-4 py-2">Within this year</td><td className="px-4 py-2">Jan 15</td></tr>
            <tr><td className="px-4 py-2">Older</td><td className="px-4 py-2">Jan 15, 2023</td></tr>
          </tbody>
        </table>
      </div>
    </DocSection>
  )
}

function CompareSection() {
  return (
    <DocSection title="Date Comparison">
      <p className="text-slate-600 mb-6">Compare instants or count calendar days in a chosen time zone.</p>
      <h2>Chainable comparisons in the next release</h2>
      <p>Use calendar days for a deadline and elapsed hours for a timer. The same local hour tomorrow can be 23 or 25 hours away.</p>
      <CodeBlock>{`import { whenny } from 'whenny'

const start = whenny.inZone('America/New_York', '2026-03-07T12:00')
const end = start.add(1, 'day')
end.diff(start, 'hours')                 // 23
end.diff(start, 'days')                  // 1
end.diff(start, 'weeks', true)           // 1 / 7
start.isBetween(start, end, 'day', '[)') // true
start.endOf('quarter').sortable          // "2026-03-31"`}</CodeBlock>
      <p>Use <code>[]</code> for both endpoints, <code>[)</code> for the start only, <code>(]</code> for the end only, or <code>()</code> for neither. The instance method defaults to neither; <code>calendar.isBetween</code> includes both.</p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Basic Usage</h2>
      <CodeBlock>{`import { compare } from 'whenny'

const result = compare(dateA, dateB)

// Human-readable comparison
result.smart()        // "3 days before" or "2 hours after"

// Raw values
result.days()         // -3 (negative = before)
result.hours()        // -72
result.minutes()      // -4320`}</CodeBlock>
    </DocSection>
  )
}

function DurationSection() {
  return (
    <DocSection title="Duration" cli="duration">
      <p className="text-slate-600 mb-6">Format time durations in various styles.</p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Format Methods</h2>
      <CodeBlock>{`import { duration } from 'whenny'

const d = duration(3661)  // 1 hour, 1 minute, 1 second

// Different formats for different use cases
d.long()      // "1 hour, 1 minute, 1 second"
d.compact()   // "1h 1m 1s"
d.brief()     // "1h 1m"        (no seconds unless < 1 minute)
d.clock()     // "1:01:01"      (like media player)
d.timer()     // "01:01:01"     (padded, like stopwatch)
d.minimal()   // "1h"           (largest unit only)
d.human()     // "about 1 hour" (approximate)`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Creating Durations</h2>
      <CodeBlock>{`import { duration, durationMs, durationBetween, until, since } from 'whenny'

// From seconds
duration(3661).compact()              // "1h 1m 1s"

// From milliseconds
durationMs(3661000).compact()         // "1h 1m 1s"

// Between two dates
durationBetween(start, end).brief()   // "2h 30m"

// From now to a future date
until(deadline).timer()               // "02:30:45"

// From a past date to now
since(createdAt).human()              // "about 3 hours"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Parse Duration Strings</h2>
      <CodeBlock>{`import { parseDuration } from 'whenny'

parseDuration('1h 30m')        // 5400 (seconds)
parseDuration('90m')           // 5400
parseDuration('2h 30m 15s')    // 9015`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Accessing Parts</h2>
      <CodeBlock>{`const d = duration(3661)

d.hours         // 1
d.minutes       // 1
d.seconds       // 1
d.totalSeconds  // 3661
d.totalMinutes  // 61
d.totalHours    // 1`}</CodeBlock>
    </DocSection>
  )
}

function ServerSection() {
  const sample = {
    timezone: 'America/New_York',
    now: '2026-03-06T16:00',
    holidays: ['2026-03-09'],
  }
  const w = whenny.context(sample)
  const ticket = w.now()
  const deadline = ticket.addBusinessHours(3)
  const signup = w.utc('2027-01-31')
  return (
    <DocSection title="Server">
      <p>Next release preview. A support ticket arrives an hour before closing on Friday. Monday is a holiday. When is a three-hour reply due?</p>
      <CodeBlock>{`import { context } from 'whenny/server'

const w = context({
  timezone: '${sample.timezone}',
  now: '${sample.now}',
  holidays: ['${sample.holidays[0]}'],
  hours: {
    open: '09:00', close: '17:00',
  },
})
const ticket = w.now()
ticket.addBusinessHours(3).log
// ${deadline.log}`}</CodeBlock>
      <p>Reply by {deadline.clock} on {deadline.format('dddd, MMM D')}. Omit <code>now</code> to capture the time once per request. The clock stays put across awaits.</p>
      <h2>Query a local day</h2>
      <p>Include the first midnight and exclude the next. <Link className="underline" href="/server">Try the same date in different time zones.</Link></p>
      <CodeBlock>{`const day = w.today().range()
const where = { createdAt: day.prisma() }
const [start, end] = day.params()
// WHERE created_at >= $1 AND created_at < $2`}</CodeBlock>
      <h2>Offer the next free appointments</h2>
      <p>Reserve the first 20 minutes. The remaining slots follow the original half-hour grid and skip closed hours.</p>
      <CodeBlock>{`const span = ticket.until(ticket.add(4, 'days'))
const busy = [ticket.until(ticket.add(20, 'minutes'))]
w.slots(span, 30, { busy, limit: 3 })`}</CodeBlock>
      <h2>Calculate recurring dates</h2>
      <p>Hand the resulting dates to your job runner. Whenny never starts a timer.</p>
      <CodeBlock>{`w.every('second Tuesday').at('9am').next()
w.every('last business day').at('5pm').next(12)`}</CodeBlock>
      <h2>Keep the original billing date</h2>
      <p>Use the signup date each time so a short February doesn’t permanently move the renewal.</p>
      <CodeBlock>{`const signup = w.utc('${signup.sortable}')
const feb = signup.nextBillingDate()
signup.nextBillingDate({ asOf: feb }).sortable // ${signup.nextBillingDate({ asOf: signup.nextBillingDate() }).sortable}
signup.prorate(9900, '2027-02-14') // ${signup.prorate(9900, '2027-02-14')} used, in cents`}</CodeBlock>
      <h2>Refresh a feed once</h2>
      <p>Each label has its own refresh time. Use the earliest one for the whole list.</p>
      <CodeBlock>{`const posted = ticket.subtract(318, 'seconds')
posted.smartPayload()
const feed = w.smartFeed([posted, ticket])
feed.refreshAt // ${w.smartFeed([ticket.subtract(318, 'seconds'), ticket]).refreshAt}`}</CodeBlock>
    </DocSection>
  )
}

function TimezoneSection() {
  return (
    <DocSection title="Timezones" cli="timezone">
      <p className="text-slate-600 mb-6">Handle timezones with the Transfer Protocol - designed for server/browser sync.</p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">The Problem</h2>
      <p className="text-slate-600 mb-4">
        When a user schedules an event, how do you ensure it displays correctly across timezones?
        The answer is UTC. There&apos;s one point in time, universally.
      </p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Browser to Server</h2>
      <CodeBlock title="Creating a Transfer">{`import { createTransfer } from 'whenny'

// User selects a date in their local timezone
const payload = createTransfer(selectedDate, {
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
})

// Result:
// {
//   iso: "2024-01-15T20:00:00.000Z",
//   originZone: "America/New_York",
//   originOffset: -300
// }

fetch('/api/events', {
  method: 'POST',
  body: JSON.stringify({ scheduledAt: payload })
})`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Server: Receiving</h2>
      <CodeBlock title="Processing the Transfer">{`import { fromTransfer } from 'whenny'

const received = fromTransfer(body.scheduledAt)

received.date           // JavaScript Date object (UTC)
received.originZone     // "America/New_York"
received.originOffset   // -300

// Store in database
await db.events.create({
  datetime: received.date,        // Store as UTC
  timezone: received.originZone,  // Remember origin
})`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Displaying Correctly</h2>
      <CodeBlock>{`import { whenny } from 'whenny'

// Display in original timezone
whenny(event.datetime).inZone(event.timezone).format('{time}')
// "3:00 PM EST"

// Display in viewer's local timezone
whenny(event.datetime).format('{time}')
// "12:00 PM" (if viewer is in PST)`}</CodeBlock>
    </DocSection>
  )
}

function CalendarSection() {
  return (
    <DocSection title="Calendar Helpers">
      <p className="text-slate-600 mb-6">
        These examples use the npm package. A business day is a day of the week you select, not a holiday calendar.
      </p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Day Queries</h2>
      <CodeBlock>{`import { calendar } from 'whenny'

calendar.isToday(date)
calendar.isYesterday(date)
calendar.isTomorrow(date)
calendar.isThisWeek(date)
calendar.isThisMonth(date)
calendar.isThisYear(date)

calendar.isWeekend(date)
calendar.isWeekday(date)
calendar.isBusinessDay(date)
calendar.isPast(date)
calendar.isFuture(date)`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Business Days</h2>
      <CodeBlock>{`import { calendar } from 'whenny'

// Check if a date is a business day
calendar.isBusinessDay(date)              // true/false

// Get next/previous business day
calendar.nextBusinessDay()                // Next business day from today
calendar.nextBusinessDay(date)            // Next business day from date
calendar.previousBusinessDay(date)        // Previous business day

// Add/subtract business days
calendar.addBusinessDays(date, 5)         // Skip weekends
calendar.addBusinessDays(date, -3)        // Go backwards
calendar.subtractBusinessDays(date, 5)    // Same as add -5

// Count business days between dates
calendar.businessDaysBetween(start, end)  // 10`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Configure Business Days</h2>
      <p>Pass a calendar to a single calculation, or call <code>configure()</code> once to set the default for the app.</p>
      <CodeBlock>{`import { calendar, createConfig, whenny } from 'whenny'

const shop = createConfig({
  calendar: {
    businessDays: ['tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
  },
})

const friday = new Date('2026-02-06T12:00:00')
whenny(calendar.nextBusinessDay(friday, shop)).xl
// "Saturday, February 7th, 2026"

whenny(calendar.nextBusinessDay(friday)).xl
// "Monday, February 9th, 2026" with the default calendar`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Boundaries</h2>
      <CodeBlock>{`calendar.startOf(date, 'day')
calendar.startOf(date, 'week')
calendar.startOf(date, 'month')
calendar.startOf(date, 'year')

calendar.endOf(date, 'day')
calendar.endOf(date, 'week')
calendar.endOf(date, 'month')
calendar.endOf(date, 'year')`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Date Arithmetic</h2>
      <CodeBlock>{`calendar.add(date, 5, 'day')        // Add 5 days
calendar.add(date, 2, 'week')       // Add 2 weeks
calendar.subtract(date, 1, 'month') // Subtract 1 month

calendar.daysUntil(futureDate)      // Days until a future date
calendar.daysSince(pastDate)        // Days since a past date`}</CodeBlock>
    </DocSection>
  )
}

function NaturalSection() {
  return (
    <DocSection title="Natural Language">
      <p className="text-slate-600 mb-6">Parse human-friendly date expressions into Date objects.</p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Basic Expressions</h2>
      <CodeBlock>{`import { parse } from 'whenny/natural'

parse('now')                    // Current date/time
parse('today')                  // Today at midnight
parse('tomorrow')               // Tomorrow at midnight
parse('yesterday')              // Yesterday at midnight

parse('next week')              // Start of next week
parse('last month')             // Start of last month
parse('next tuesday')           // The coming Tuesday`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Time Expressions</h2>
      <CodeBlock>{`parse('tomorrow at 3pm')
parse('next friday at 10:30')
parse('in 2 hours')
parse('in 30 minutes')
parse('in 3 days')`}</CodeBlock>
      <h2>Business days in the next release</h2>
      <CodeBlock>{`import { createConfig } from 'whenny'
import { parse } from 'whenny/natural'

const config = createConfig({ calendar: { holidays: ['2027-01-01'] } })
parse('next business day at 3pm', {
  from: new Date('2026-12-31T17:00Z'),
  timezone: 'America/New_York',
  config,
})?.toISOString() // "2027-01-04T20:00:00.000Z"`}</CodeBlock>
    </DocSection>
  )
}

function ReactSection() {
  return (
    <DocSection title="React Hooks" cli="react">
      <p className="text-slate-600 mb-6">React bindings for common date patterns.</p>
      <CodeBlock>{`npm install whenny-react`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">useRelativeTime</h2>
      <p className="text-slate-600 mb-3">Auto-updating relative time display.</p>
      <CodeBlock>{`import { useRelativeTime } from 'whenny-react'

function Comment({ createdAt }) {
  const timeAgo = useRelativeTime(createdAt)
  // Automatically updates: "just now" -> "1 min ago" -> "2 min ago"

  return <span className="text-gray-500">{timeAgo}</span>
}

// With custom update interval
const timeAgo = useRelativeTime(createdAt, {
  updateInterval: 30000,  // Update every 30s (default: 60s)
})`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">useCountdown</h2>
      <p className="text-slate-600 mb-3">Countdown timer with all the parts.</p>
      <CodeBlock>{`import { useCountdown } from 'whenny-react'

function SaleTimer({ endsAt }) {
  const { days, hours, minutes, seconds, isExpired } = useCountdown(endsAt)

  if (isExpired) {
    return <span>Sale ended</span>
  }

  return (
    <div>
      <span>{days}d</span>
      <span>{hours}h</span>
      <span>{minutes}m</span>
      <span>{seconds}s</span>
    </div>
  )
}`}</CodeBlock>
    </DocSection>
  )
}

function ConfigSection() {
  return (
    <DocSection title="Configuration">
      <p className="text-slate-600 mb-6">
        Customize Whenny's output by configuring styles, strings, thresholds, and formats.
      </p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Style Configuration</h2>
      <CodeBlock>{`import { configure } from 'whenny'

// Configure your T-shirt size styles
configure({
  styles: {
    xs: 'D/M',                     // Extra small
    sm: 'D MMM',                   // Small
    md: 'D MMM YYYY',              // Medium
    lg: 'Do MMMM, YYYY',           // Large
    xl: 'dddd, Do MMMM, YYYY',     // Extra large
    time: 'HH:mm',                 // Time only
    sortable: 'YYYY-MM-DD',        // Machine sortable
    log: 'YYYY-MM-DD HH:mm:ss',    // Log format
  }
})

// Now use everywhere
whenny(date).md  // "3 Feb 2024"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Relative Time Configuration</h2>
      <CodeBlock>{`configure({
  relative: {
    justNow: 'moments ago',
    minutesAgo: (n) => \`\${n}m ago\`,
    hoursAgo: (n) => \`\${n}h ago\`,
    thresholds: {
      justNow: 30,        // < 30s = "just now"
      seconds: 60,        // < 60s = "X seconds ago"
      minutes: 3600,      // < 1hr = "X minutes ago"
      hours: 86400,       // < 24hr = "X hours ago"
    },
  }
})

// Now all relative times use your config
whenny(date).relative()  // "moments ago", "5m ago", "2h ago"`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Business Days Configuration</h2>
      <CodeBlock>{`configure({
  calendar: {
    weekStartsOn: 'monday',
    businessDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
  }
})`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Using Themes</h2>
      <CodeBlock>{`import { configure } from 'whenny'
import { slack, twitter, formal, technical, github } from 'whenny/themes'

// Use a pre-built theme
configure(slack)

// Or extend one
configure({
  ...slack,
  styles: {
    ...slack.styles,
    md: 'MMM Do, YYYY',
  },
  relative: {
    ...slack.relative,
    justNow: 'right now',
  }
})`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Available Themes</h2>
      <div className="overflow-x-auto my-4">
        <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-2 border-b border-slate-200 font-medium text-slate-700">Theme</th>
              <th className="text-left px-4 py-2 border-b border-slate-200 font-medium text-slate-700">Style</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-600">
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">casual</td><td className="px-4 py-2">Default friendly: "just now", "5 minutes ago"</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">formal</td><td className="px-4 py-2">Professional: "a moment ago", "January 15th, 2024"</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">slack</td><td className="px-4 py-2">Slack-style: "just now", "5 min", "Yesterday at 3:45 PM"</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">twitter</td><td className="px-4 py-2">Ultra-compact: "now", "5m", "1h", "Jan 15"</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">minimal</td><td className="px-4 py-2">Clean: "now", "5m ago", "1d ago"</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">technical</td><td className="px-4 py-2">ISO 8601: "2024-01-15T15:45:00+00:00"</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">discord</td><td className="px-4 py-2">Discord-style: "Today at 3:45 PM"</td></tr>
            <tr><td className="px-4 py-2 font-mono text-xs text-slate-800">github</td><td className="px-4 py-2">GitHub-style: "now", "2 minutes ago", "on Jan 15, 2024"</td></tr>
          </tbody>
        </table>
      </div>
    </DocSection>
  )
}

function CLISection() {
  return (
    <DocSection title="CLI">
      <p className="text-slate-600 mb-6">The Whenny CLI lets you add modules directly to your project (shadcn style).</p>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Initialize</h2>
      <CodeBlock>{`npx create-whenny init

# Options
npx create-whenny init --minimal    # Just core, nothing else
npx create-whenny init --full       # Everything included
npx create-whenny init -y           # Skip prompts, use defaults`}</CodeBlock>

      <h2 className="text-lg font-medium text-slate-900 mt-8 mb-3">Add Modules</h2>
      <CodeBlock>{`npx create-whenny add relative
npx create-whenny add smart timezone
npx create-whenny add all`}</CodeBlock>
    </DocSection>
  )
}
