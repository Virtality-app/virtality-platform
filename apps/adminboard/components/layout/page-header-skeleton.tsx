import { Skeleton } from '@/components/ui/skeleton'

/** Stands in for PageHeader while a route loads. */
const PageHeaderSkeleton = () => (
  <div className='flex flex-col gap-2'>
    <Skeleton className='h-8 w-56' />
    <Skeleton className='h-4 w-full max-w-xl' />
  </div>
)

export default PageHeaderSkeleton
