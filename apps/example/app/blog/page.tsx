'use client'

import Link from 'next/link'
import { SiteHeader } from '../components/site-header'
import { SiteFooter } from '../components/site-footer'
import { getPublishedPosts } from './posts'
import { whenny } from 'whenny'

export default function BlogPage() {
  const posts = getPublishedPosts()

  return (
    <main className="min-h-screen bg-white">
      <SiteHeader />

      <div className="frame py-16 sm:py-24 grid gap-8 lg:grid-cols-3 lg:gap-16">
        <div>
          <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 mb-4">Blog</h1>
          <p className="text-base text-slate-600">
            Thoughts on dates, timezones, AI, and building developer tools.
          </p>
        </div>
        <div className="lg:col-span-2 min-w-0">

        {posts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-500">No posts published yet. Check back soon!</p>
          </div>
        ) : (
          <div className="space-y-8">
            {posts.map((post) => (
              <article key={post.slug} className="group pb-8 border-b border-slate-200 last:border-0">
                <Link href={`/blog/${post.slug}`} className="block">
                  <div className="flex items-center gap-3 text-sm text-slate-500 mb-3">
                    <span className="font-medium text-slate-700">{post.author}</span>
                    <span>·</span>
                    <time dateTime={post.publishDate}>
                      {whenny(new Date(post.publishDate + 'T12:00:00')).lg}
                    </time>
                    <span>·</span>
                    <span>{post.readTime}</span>
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900 group-hover:text-blue-600 transition-colors mb-3">
                    {post.title}
                  </h2>
                  <p className="text-slate-600 mb-4 leading-relaxed">{post.subtitle}</p>
                  <div className="flex gap-2">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-1 text-sm bg-slate-100 text-slate-600 rounded"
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
        <div className="mt-12 pt-8 border-t border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 mb-2">Coming Soon</h2>
          <p className="text-base text-slate-600">
            More posts on TypeScript date handling and AI integration.
          </p>
        </div>
        </div>
      </div>
      <SiteFooter />
    </main>
  )
}
