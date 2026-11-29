import SeeAllLink from '@/components/shared/see-all-link'

/** /news with nothing published yet. */
const NewsEmpty = () => (
  <div className='container mx-auto px-4 py-16 md:px-8'>
    <p className='max-w-xl text-lg text-pretty text-slate-600 dark:text-slate-400'>
      No news yet.
    </p>
    <SeeAllLink href='/blog' label='Read the blog' className='mt-4' />
  </div>
)

export default NewsEmpty
