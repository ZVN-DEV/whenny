import Link from 'next/link'
import { SiteHeader } from './components/site-header'
import { SiteFooter } from './components/site-footer'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-white flex flex-col">
      <SiteHeader />
      <div className="frame flex-1 py-16 sm:py-24">
        <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 mb-4">Page Not Found</h1>
        <p className="text-base text-slate-600 mb-8">This page doesn&apos;t exist. It may have moved.</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/" className="px-6 py-3 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-700 transition-colors text-base text-center">
            Go Home
          </Link>
          <Link href="/docs" className="px-6 py-3 bg-white text-slate-900 border border-slate-200 rounded-lg font-medium hover:bg-slate-50 transition-colors text-base text-center">
            Read the Docs
          </Link>
        </div>
      </div>
      <SiteFooter />
    </main>
  )
}
