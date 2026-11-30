import SeeAllLink from '@/components/shared/see-all-link'
import { getPosts } from '@/sections/blog'

/** /news with nothing published yet. Points to the blog only when it has Posts. */
const NewsEmpty = async () => {
  const posts = await getPosts().catch(() => [])

  return (
    <div className='container mx-auto px-4 py-16 md:px-8'>
      <p className='max-w-xl text-lg text-pretty text-slate-600 dark:text-slate-400'>
        No news yet.
      </p>
      {posts.length > 0 ? (
        <SeeAllLink href='/blog' label='Read the blog' className='mt-4' />
      ) : null}
    </div>
  )
}

export default NewsEmpty
