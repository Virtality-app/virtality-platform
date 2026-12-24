// PROTOTYPE: throwaway.
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A titled list of rows, separated by hairlines instead of boxed in cards. */
const Section = ({
  title,
  lead,
  className,
  children,
}: {
  title: string
  lead?: string
  className?: string
  children: ReactNode
}) => (
  <section className={cn('flex min-w-0 flex-col', className)}>
    <h2 className='text-xl font-semibold'>{title}</h2>
    {lead ? <p className='text-muted-foreground mt-1'>{lead}</p> : null}
    <div className='mt-3 divide-y border-y'>{children}</div>
  </section>
)

export default Section
