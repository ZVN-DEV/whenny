import type { Metadata } from 'next'
import { LITTLE_FRIEND_ENABLED, LITTLE_FRIEND_SITE_KEY } from '@/lib/little-friend'
import LittleFriendEvents from './little-friend'
import { SiteFooter, SiteHeader } from './components/site-frame'
import { pageMetadata } from './page-metadata'
import './globals.css'
import './reading.css'

const title = 'Whenny | Immutable TypeScript dates in the spirit of Moment.js'
const description = 'Chain date calculations, format timestamps and work across time zones. Preview Whenny 2.0 for business hours, booking slots and billing cycles.'
const url = 'https://whenny.dev'

export const metadata: Metadata = {
  metadataBase: new URL(url),
  ...pageMetadata('/', title, description),
  title: {
    default: title,
    template: '%s | Whenny',
  },
  keywords: [
    'TypeScript date library', 'Moment.js alternative', 'immutable dates',
    'time zones', 'business hours', 'recurring schedules', 'billing cycles',
    'smart date formatting', 'React date hooks',
  ],
  authors: [{ name: 'Whenny Contributors' }],
  creator: 'Whenny',
  publisher: 'Whenny',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  category: 'technology',
  classification: 'Software Development',
}

/*
 * JSON-LD Structured Data for rich search results.
 *
 * This object is fully static (no user input, no dynamic interpolation) and is
 * serialized into a <script type="application/ld+json"> tag via
 * dangerouslySetInnerHTML. This is the standard pattern recommended by Next.js
 * for JSON-LD (see https://nextjs.org/docs/app/building-your-application/optimizing/metadata#json-ld).
 * Because the data is a compile-time constant with no external or user-supplied
 * values, there is no XSS risk from using dangerouslySetInnerHTML here.
 */
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Whenny',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Cross-platform',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  description,
  url,
  author: {
    '@type': 'Organization',
    name: 'Whenny Contributors',
  },
  programmingLanguage: ['TypeScript', 'JavaScript'],
  keywords: 'TypeScript date library, business calendars, time zones, scheduling, Moment.js alternative',
} as const

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/instrument-sans.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {LITTLE_FRIEND_ENABLED && (
          <>
            <script
              defer
              src="https://cdn.littlefriend.io/lf.js"
              data-site={LITTLE_FRIEND_SITE_KEY}
              data-mode="journey"
            />
            <script
              defer
              src="https://cdn.littlefriend.io/lf-replay.js"
              data-site={LITTLE_FRIEND_SITE_KEY}
            />
          </>
        )}
      </head>
      <body className="font-sans">
        {LITTLE_FRIEND_ENABLED && <LittleFriendEvents />}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:rounded-lg focus:text-sm focus:font-medium focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <div id="main-content" tabIndex={-1}>
          {children}
        </div>
        <SiteFooter />
      </body>
    </html>
  )
}
