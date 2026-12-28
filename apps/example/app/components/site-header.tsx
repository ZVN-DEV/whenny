'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links: { href: string; label: string; lf?: string }[] = [
  { href: '/demo', label: 'Demo', lf: 'nav.demo' },
  { href: '/docs', label: 'Docs', lf: 'nav.docs' },
  { href: '/blog', label: 'Blog' },
]

export function SiteHeader() {
  const pathname = usePathname() ?? '/'

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <div className="frame h-14 flex items-center justify-between gap-4">
        <Link href="/" className="text-base font-semibold text-slate-900">Whenny</Link>
        <nav className="flex items-center gap-4 sm:gap-6">
          {links.map((link) => {
            const current = pathname === link.href || pathname.startsWith(link.href + '/')
            return (
              <Link
                key={link.href}
                href={link.href}
                data-lf={link.lf}
                aria-current={current ? 'page' : undefined}
                className={`text-sm transition-colors ${current ? 'text-slate-900 font-medium' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {link.label}
              </Link>
            )
          })}
          <a href="https://github.com/ZVN-DEV/whenny" data-lf="nav.github" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">GitHub</a>
        </nav>
      </div>
    </header>
  )
}
