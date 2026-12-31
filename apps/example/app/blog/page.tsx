'use client'

import Link from 'next/link'
import { getPublishedPosts } from './posts'
import { whenny } from 'whenny'

export default function BlogPage() {
  const posts = getPublishedPosts()

  return (
    <main className="inner blog min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">Blog</h1>
        <p className="text-slate-600 mb-12">
          Thoughts on dates, timezones, AI, and building developer tools.
        </p>

        {posts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-500">No posts published yet. Check back soon!</p>
          </div>
        ) : (
          <div className="space-y-12">
            {posts.map((post) => (
              <article key={post.slug} className="group pb-10 border-b border-slate-100 last:border-0">
                <Link href={`/blog/${post.slug}`} className="post-link">
                  <div className="post-meta">
                    <span className="font-medium text-slate-700">{post.author}</span>
                    <span>·</span>
                    <PostDate date={post.publishDate} />
                    <span>·</span>
                    <span>{post.readTime}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 group-hover:text-blue-600 transition-colors mb-3">
                    {post.title}
                  </h2>
                  <p className="text-slate-600 mb-4 leading-relaxed">{post.subtitle}</p>
                  <div className="flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 text-xs bg-slate-100 text-slate-600 rounded-full"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}

        {/* Coming Soon Section */}
        <div className="mt-16 pt-8 border-t border-slate-200">
          <h3 className="text-lg font-medium text-slate-900 mb-4">Coming Soon</h3>
          <div className="space-y-3 text-slate-500">
            <p className="flex items-center gap-2">
              <span className="w-2 h-2 bg-slate-300 rounded-full"></span>
              More posts on TypeScript date handling and AI integration
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}

function PostDate({ date }: { date: string }) {
  const published = whenny(date + 'T12:00:00')
  return (
    <time dateTime={date} aria-label={published.lg}>
      <span>{published.format('MMM')}</span>
      <b>{published.format('D')}</b>
      {published.format('YYYY')}
    </time>
  )
}
