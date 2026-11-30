import PageBreadcrumbs, {
  type PageCrumb,
} from '@/components/layout/page-breadcrumbs'
import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: ReactNode
  /** One line on what the page controls and who it reaches. */
  description?: ReactNode
  /** The page's primary action, or a related link. */
  actions?: ReactNode
  /** Set on detail pages, so there is a way back to the list. */
  breadcrumbs?: PageCrumb[]
}

/** Headline, description and actions at the top of every Adminboard page. */
const PageHeader = ({
  title,
  description,
  actions,
  breadcrumbs,
}: PageHeaderProps) => (
  <header className='flex flex-col gap-2'>
    {breadcrumbs?.length ? <PageBreadcrumbs crumbs={breadcrumbs} /> : null}
    <div className='flex flex-wrap items-end justify-between gap-4'>
      <div className='flex max-w-3xl min-w-0 flex-col gap-1'>
        <h1 className='text-2xl font-semibold tracking-tight'>{title}</h1>
        {description ? (
          <p className='text-muted-foreground text-sm text-pretty'>
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className='flex flex-wrap items-center gap-2'>{actions}</div>
      ) : null}
    </div>
  </header>
)

export default PageHeader
