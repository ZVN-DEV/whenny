'use client'

import Link from 'next/link'
import { useState } from 'react'
import { whenny } from 'whenny'
import { DateType, sizes } from '../components/date-type'
import { SizeScale } from '../components/date-playground'
import { getPublishedPosts } from './posts'

export default function BlogPage() {
  const [index, setIndex] = useState(2)
  const posts = getPublishedPosts()

  return (
    <main className="inner blog">
      <div className="journal">
        <div className="journal-head">
          <div>
            <h1>Blog</h1>
            <p>Notes on dates, time zones and building Whenny.</p>
          </div>
          <SizeScale index={index} choose={setIndex} />
        </div>
        {posts.length === 0 && <p>No posts published yet.</p>}
        {posts.map(post => (
          <article key={post.slug}>
            <Link href={'/blog/' + post.slug} className="post-link">
              <DateType date={whenny(post.publishDate + 'T12:00:00')} size={sizes[index]} />
              <div>
                <h2>{post.title}</h2>
                <p>{post.subtitle}</p>
                <div className="post-meta">
                  <span>{post.author}</span>
                  <span>{post.readTime}</span>
                  <span>{post.tags.map(tag => '#' + tag).join('  ')}</span>
                </div>
              </div>
            </Link>
          </article>
        ))}
        <aside>
          <h3>Coming Soon</h3>
          <p>More posts on TypeScript date handling and AI integration</p>
        </aside>
      </div>
    </main>
  )
}
