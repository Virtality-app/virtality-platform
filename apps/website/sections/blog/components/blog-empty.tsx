import SeeAllLink from '@/components/shared/see-all-link'

/** /blog with no published Posts: point to News instead of an empty page. */
const BlogEmpty = () => (
  <div className='container mx-auto px-4 py-16 md:px-8'>
    <p className='max-w-xl text-lg text-pretty text-slate-600 dark:text-slate-400'>
      No articles yet. Events, showcases and announcements are in News.
    </p>
    <SeeAllLink href='/news' label='Go to News' className='mt-4' />
  </div>
)

export default BlogEmpty
