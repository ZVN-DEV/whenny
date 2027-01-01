import type { Metadata } from 'next'

// Next replaces nested metadata on child routes. Keep shared links and
// search results on the same title, description, image and canonical URL.
export function pageMetadata(path: string, title: string, description: string): Metadata {
  const shareTitle = path === '/' ? 'Whenny | Dates that think like your app.' : title + ' | Whenny'
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: 'Whenny',
      locale: 'en_US',
      url: path,
      title: shareTitle,
      description,
      images: [{
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Whenny: Dates that think like your app. A clock rises over a coastal landscape.',
      }],
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description,
      images: ['/og-image.png'],
    },
  }
}
