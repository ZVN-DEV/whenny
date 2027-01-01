'use client'

import { useEffect, useState } from 'react'
import { createConfig, smart, whenny } from 'whenny'
import { parse } from 'whenny/natural'
import { slack } from 'whenny/themes'
import { CopyButton } from './copy'

const phrases = ['10 seconds ago', '12 minutes ago', '3 days ago', 'tomorrow at 3pm']
// Mirror configure(slack)'s defaults without changing any other example.
const slackRules = createConfig(slack)

export function SmartLabels() {
  const [now, setNow] = useState<Date>()
  const [compact, setCompact] = useState(false)
  useEffect(() => setNow(new Date()), [])

  const code = `import { whenny${compact ? ', configure' : ''} } from 'whenny'
import { parse } from 'whenny/natural'
${compact ? "import { slack } from 'whenny/themes'\n\nconfigure(slack)\n" : ''}
const phrases = ${JSON.stringify(phrases)}
for (const phrase of phrases) {
  const date = parse(phrase)
  if (date) console.log(whenny(date).local().smart())
}`

  return (
    <section className="lesson labels">
      <div>
        <h2>When does “just now” get old?</h2>
        <p>Turn plain English into dates with <code>parse()</code>. Let <code>.smart()</code> pick the right label as time passes, from minutes ago to a full date.</p>
        <label className="theme-choice">
          <input type="checkbox" checked={compact} onChange={event => setCompact(event.target.checked)} />
          Use the Slack theme
        </label>
      </div>
      <div className="calls" aria-live="polite">
        {phrases.map(phrase => {
          const date = now && parse(phrase, { from: now })
          return (
            <div key={phrase}>
              <code>parse('{phrase}')</code>
              <span>{date && smart(date, { for: whenny(date).zone, from: now, config: compact ? slackRules : undefined })}</span>
            </div>
          )
        })}
        <CopyButton className="copy-example" text={code}>Copy example</CopyButton>
      </div>
    </section>
  )
}
