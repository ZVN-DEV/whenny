import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { CopyButton } from './components/copy'
import { DatePlayground } from './components/date-playground'
import './home.css'

// Make the initial calendar current, even before the browser applies its timezone.
export const dynamic = 'force-dynamic'

export default function HomePage() {
  return (
    <main className="home">
      <DatePlayground initialTime={Date.now()} />
      <section className="install">
        <div className="wrap">
          <div>
            <h2>Get Whenny</h2>
            <p>Install the TypeScript package, or use the CLI to drop the source files into your project.</p>
            <Link className="text-link" href="/docs">Installation guide <ArrowUpRight /></Link>
          </div>
          <div className="commands">
            {['npm install whenny', 'npx create-whenny init'].map(command => (
              <CopyButton key={command} text={command} className="command">
                <code>{command}</code>
              </CopyButton>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
