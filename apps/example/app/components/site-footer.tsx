import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 py-8">
      <div className="frame flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-slate-500">Built for the AI era. Own your code.</p>
        <nav className="flex items-center gap-6">
          <Link href="/demo" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">Demo</Link>
          <Link href="/docs" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">Docs</Link>
          <Link href="/blog" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">Blog</Link>
          <a href="https://github.com/ZVN-DEV/whenny" data-lf="footer.github" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">GitHub</a>
        </nav>
      </div>
    </footer>
  )
}
