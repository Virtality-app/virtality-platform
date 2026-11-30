import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'
import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'

type EmptyStateProps = {
  /** One line saying what is missing. */
  title: string
  /** What the empty state means, or what happens next. */
  description?: ReactNode
  icon?: LucideIcon
  /** The next step, such as a create button. */
  action?: ReactNode
  className?: string
}

/** A list, table or section with nothing in it yet. */
const EmptyState = ({
  title,
  description,
  icon: Icon = Inbox,
  action,
  className,
}: EmptyStateProps) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center',
      className,
    )}
  >
    <div className='bg-muted text-muted-foreground flex size-10 items-center justify-center rounded-full'>
      <Icon className='size-5' aria-hidden='true' />
    </div>
    <div className='flex max-w-md flex-col gap-1'>
      <p className='text-sm font-medium'>{title}</p>
      {description ? (
        <p className='text-muted-foreground text-sm text-pretty'>
          {description}
        </p>
      ) : null}
    </div>
    {action ? <div className='mt-1'>{action}</div> : null}
  </div>
)

export default EmptyState
