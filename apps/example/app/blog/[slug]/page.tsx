'use client'

import Link from 'next/link'
import { SiteHeader } from '../../components/site-header'
import { SiteFooter } from '../../components/site-footer'
import { useParams } from 'next/navigation'
import { getPostBySlug, getPublishedPosts } from '../posts'
import { whenny } from 'whenny'
import ReactMarkdown from 'react-markdown'
import rehypeSanitize from 'rehype-sanitize'

export default function BlogPostPage() {
  const params = useParams()
  const slug = params.slug as string
  const post = getPostBySlug(slug)

  // Determine previous/next posts for navigation
  const publishedPosts = getPublishedPosts()
  const currentIndex = publishedPosts.findIndex(p => p.slug === slug)
  const prevPost = currentIndex > 0 ? publishedPosts[currentIndex - 1] : null
  const nextPost = currentIndex < publishedPosts.length - 1 ? publishedPosts[currentIndex + 1] : null

  if (!post) {
    return (
      <main className="min-h-screen bg-white">
        <SiteHeader />
        <div className="frame py-16 sm:py-24">
          <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 mb-4">Post Not Found</h1>
          <p className="text-slate-600 mb-8">This post doesn't exist or hasn't been published yet.</p>
          <Link href="/blog" className="text-blue-600 hover:text-blue-700">
            ← Back to Blog
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-white">
      <SiteHeader />

      <article className="frame py-16 sm:py-24">
        {/* Back link */}
        <Link href="/blog" className="text-sm text-slate-600 hover:text-slate-900 transition-colors mb-8 inline-block">
          ← Back to Blog
        </Link>

        {/* Header */}
        <header className="mb-12">
          <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 mb-4">
            {post.title}
          </h1>
          <p className="text-lg text-slate-600">{post.subtitle}</p>
        </header>

        <div className="grid gap-8 lg:grid-cols-3 lg:gap-16">
          {/* Author, meta and tags */}
          <aside className="border-t border-slate-200 pt-6 lg:border-0 lg:pt-0">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                {post.author.charAt(0)}
              </div>
              <div>
                <p className="font-medium text-slate-900">{post.author}</p>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <time dateTime={post.publishDate}>
                    {whenny(new Date(post.publishDate + 'T12:00:00')).lg}
                  </time>
                  <span>·</span>
                  <span>{post.readTime}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-6">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-1 text-sm bg-slate-100 text-slate-600 rounded"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </aside>

          <div className="lg:col-span-2 min-w-0">
        {/* Content */}
        <div className="post-body">
          <ReactMarkdown
            rehypePlugins={[rehypeSanitize]}
            components={{
              code: ({ className, children, ...props }) => {
                const isInline = !className
                if (isInline) {
                  return (
                    <code className="bg-slate-100 text-slate-800 px-1 rounded text-sm" {...props}>
                      {children}
                    </code>
                  )
                }
                return (
                  <code className={className} {...props}>
                    {children}
                  </code>
                )
              },
              pre: ({ children }) => (
                <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto text-sm">
                  {children}
                </pre>
              ),
            }}
          >
            {post.content}
          </ReactMarkdown>
        </div>

        {/* Footer */}
        <footer className="mt-12 pt-8 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
            <div>
              <p className="text-sm text-slate-500">Share this post</p>
              <div className="flex gap-3 mt-2">
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(`https://whenny.dev/blog/${post.slug}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Twitter
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`https://whenny.dev/blog/${post.slug}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-600 hover:text-slate-900 transition-colors"
                >
                  LinkedIn
                </a>
              </div>
            </div>
            <Link href="/blog" className="text-blue-600 hover:text-blue-700 text-sm">
              ← More posts
            </Link>
          </div>

          {/* Previous / Next Post Navigation */}
          {(prevPost || nextPost) && (
            <nav aria-label="Blog post navigation" className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-slate-100">
              {prevPost ? (
                <Link
                  href={`/blog/${prevPost.slug}`}
                  className="group flex flex-col p-4 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors"
                >
                  <span className="text-xs text-slate-400 mb-1 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Previous
                  </span>
                  <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors line-clamp-1">
                    {prevPost.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}
              {nextPost ? (
                <Link
                  href={`/blog/${nextPost.slug}`}
                  className="group flex flex-col items-end p-4 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors text-right"
                >
                  <span className="text-xs text-slate-400 mb-1 flex items-center gap-1">
                    Next
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                  <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors line-clamp-1">
                    {nextPost.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}
            </nav>
          )}
        </footer>
          </div>
        </div>
      </article>
      <SiteFooter />
    </main>
  )
}
