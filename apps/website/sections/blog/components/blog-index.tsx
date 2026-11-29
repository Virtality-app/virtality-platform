import { cn } from '@/lib/utils'
import PhotoTile from '@/components/shared/photo-tile'
import type { ResolvedPost } from '../types'
import { toPostTile } from '../lib/tile'
import BlogEmpty from './blog-empty'

type BlogIndexProps = {
  posts: ResolvedPost[]
  featured: ResolvedPost | undefined
}

/**
 * A four-column photo grid. The lead tile is 2×2 from `sm` up: the Featured
 * Post when there is one, else the newest.
 */
const BlogIndex = ({ posts, featured }: BlogIndexProps) => {
  const lead = posts.find((post) => post.slug === featured?.slug)
  const ordered = lead
    ? [lead, ...posts.filter((post) => post !== lead)]
    : posts

  return (
    <div className='min-h-screen bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-slate-100'>
      <header className='border-b border-slate-300/70 dark:border-zinc-800'>
        <div className='container mx-auto px-4 py-16 md:px-8 md:py-20'>
          <h1 className='text-vital-blue-700 max-w-3xl text-4xl font-medium tracking-tight text-balance md:text-5xl'>
            Clinical stories and insights
          </h1>
          <p className='mt-4 max-w-2xl text-lg text-pretty text-slate-600 dark:text-slate-400'>
            Patient stories, clinician perspectives and lessons from VR
            rehabilitation.
          </p>
        </div>
      </header>

      {ordered.length === 0 ? (
        <BlogEmpty />
      ) : (
        <div className='container mx-auto grid auto-rows-[180px] gap-4 px-4 py-12 sm:grid-cols-2 md:px-8 lg:grid-cols-4'>
          {ordered.map((post, index) => (
            <PhotoTile
              key={post.slug}
              item={toPostTile(post)}
              large={index === 0}
              sizes={
                index === 0
                  ? '(max-width: 639px) calc(100vw - 2rem), 50vw'
                  : '(max-width: 639px) calc(100vw - 2rem), (max-width: 1023px) 50vw, 25vw'
              }
              className={cn(index === 0 && 'sm:col-span-2 sm:row-span-2')}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default BlogIndex
