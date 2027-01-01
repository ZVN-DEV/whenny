import { pageMetadata } from '../page-metadata'

export const metadata = pageMetadata(
  '/docs',
  'TypeScript date library documentation',
  'Install Whenny, chain date calculations and format timestamps. Learn what changes in 2.0, from calendar rules to server-side labels.',
)

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
