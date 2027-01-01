'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'

const github = 'https://github.com/ZVN-DEV/whenny'
const links = [
  ['/docs', 'Docs'],
  ['/demo', 'Examples'],
]

function Brand() {
  return (
    <Link href="/" className="brand">
      <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor"
        strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 11v11c0 14 17 12 17-1v-5C20 7 13 9 14 18c2 15 18 21 22-4" />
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
