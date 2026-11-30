import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export type ContentSkeletonVariant = 'list' | 'cards' | 'form'

type ContentSkeletonProps = {
  /** `list` for tables and lists, `cards` for dashboards, `form` for a single form. */
  variant?: ContentSkeletonVariant
  /** Rows in a list, or fields in a form. */
  count?: number
  className?: string
}

/** A placeholder shaped like the content that is loading. */
const ContentSkeleton = ({
  variant = 'list',
  count,
  className,
}: ContentSkeletonProps) => {
  if (variant === 'cards') {
    return (
      <div
        aria-busy='true'
        aria-label='Loading'
        className={cn('flex flex-col gap-6', className)}
      >
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className='h-32 rounded-xl' />
          ))}
        </div>
        <div className='grid gap-4 lg:grid-cols-3'>
          <Skeleton className='h-72 rounded-xl lg:col-span-2' />
          <Skeleton className='h-72 rounded-xl' />
        </div>
      </div>
    )
  }

  if (variant === 'form') {
    return (
      <div
        aria-busy='true'
        aria-label='Loading'
        className={cn('flex max-w-3xl flex-col gap-6', className)}
      >
        {Array.from({ length: count ?? 3 }, (_, index) => (
          <div key={index} className='flex flex-col gap-2'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-9 w-full' />
          </div>
        ))}
        <Skeleton className='h-9 w-32' />
      </div>
    )
  }

  return (
    <div
      aria-busy='true'
      aria-label='Loading'
      className={cn('flex flex-col gap-4', className)}
    >
      <div className='flex items-center gap-2'>
        <Skeleton className='h-9 w-full max-w-sm' />
        <Skeleton className='ml-auto h-9 w-28' />
      </div>
      <div className='flex flex-col divide-y rounded-xl border'>
        {Array.from({ length: count ?? 6 }, (_, index) => (
          <div key={index} className='flex items-center gap-4 px-4 py-3'>
            <Skeleton className='h-5 w-1/3' />
            <Skeleton className='h-5 w-1/4' />
            <Skeleton className='ml-auto h-5 w-16' />
          </div>
        ))}
      </div>
    </div>
  )
}

export default ContentSkeleton
