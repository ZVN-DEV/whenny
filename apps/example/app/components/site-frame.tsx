'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowUpRight, Github } from 'lucide-react'

const github = 'https://github.com/ZVN-DEV/whenny'
const links = [
  ['/docs', 'Docs'],
  ['/demo', 'Demo'],
  ['/blog', 'Blog'],
]

function Brand() {
  return (
    <Link href="/" className="brand">
      <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
        <g transform="rotate(-9 24 24)">
          <path d="M10 38 6 44M37 38l4 6M24 10V5m-4 0h8" />
          <path fill="var(--sun)" d="M4 18C-3 10 9 0 16 6ZM32 6c8-6 19 6 12 12Z" />
          <circle cx="24" cy="26" r="18.7" fill="var(--sun)" />
          <circle cx="24" cy="26" r="14.3" fill="var(--paper)" strokeWidth="2" />
          <path d="M17 21l7 6 8-9" strokeWidth="3.4" />
          <path d="M20 32q4 4 8 0" strokeWidth="2" />
        </g>
      </svg>
      Whenny
    </Link>
  )
}

export function SiteHeader() {
  const path = usePathname()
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
            <Github size={19} strokeWidth={2.4} aria-hidden="true" />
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
