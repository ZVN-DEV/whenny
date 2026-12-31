'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { ArrowUpRight } from 'lucide-react'

const github = 'https://github.com/ZVN-DEV/whenny'
const links = [
  ['/docs', 'Docs'],
  ['/demo', 'Demo'],
  ['/blog', 'Blog'],
]

function Brand() {
  return <Link href="/" className="brand">Whenny</Link>
}

export function SiteHeader() {
  const path = usePathname()

  // A single field of colour, lightest at local noon.
  useEffect(() => {
    const sync = () => {
      const hour = new Date().getHours()
      const daylight = 50 - 50 * Math.cos(hour * Math.PI / 12)
      document.documentElement.style.setProperty('--daylight', daylight + '%')
    }
    sync()
    const timer = setInterval(sync, 60_000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return (
    <header className={path === '/' ? 'site-head home-head' : 'site-head'}>
      <div className="site-row">
        <Brand />
        <nav aria-label="Main">
          {links.map(([url, label]) => (
            <Link key={url} href={url} data-lf={'nav.' + url.slice(1)} aria-current={path.startsWith(url) ? 'page' : undefined}>
              {label}
            </Link>
          ))}
          <a className="github-link" href={github} data-lf="nav.github" aria-label="GitHub">
            <span>GitHub</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="site-row">
        <Brand />
        <nav aria-label="Footer">
          {links.map(([url, label]) => <Link key={url} href={url}>{label}</Link>)}
          <Link href="/server">Server demo</Link>
          <a href="https://www.npmjs.com/package/whenny">npm</a>
          <a href={github} data-lf="footer.github">GitHub</a>
        </nav>
      </div>
    </footer>
  )
}
