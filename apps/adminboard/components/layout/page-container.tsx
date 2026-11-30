import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

type PageContainerProps = {
  children: ReactNode
  /** `narrow` caps a single form at a readable width. Data pages use the full width. */
  width?: 'full' | 'narrow'
  className?: string
}

/** The padded content area every Adminboard page sits in. */
const PageContainer = ({
  children,
  width = 'full',
  className,
}: PageContainerProps) => (
  <div
    className={cn(
      'flex min-w-0 flex-col gap-6 p-6 md:p-8',
      width === 'narrow' && 'max-w-3xl',
      className,
    )}
  >
    {children}
  </div>
)

export default PageContainer
