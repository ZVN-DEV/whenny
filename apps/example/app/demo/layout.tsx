import { pageMetadata } from '../page-metadata'

export const metadata = pageMetadata(
  '/demo',
  'Interactive date examples',
  'Try smart timestamps, change your workweek and watch a React countdown. See what each Whenny call returns in your time zone.',
)

export default function DemoLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
