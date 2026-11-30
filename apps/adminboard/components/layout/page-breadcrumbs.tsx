import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { Fragment } from 'react'

export type PageCrumb = {
  label: string
  href: string
}

type PageBreadcrumbsProps = {
  /** Ancestors of the current page, outermost first. The current page is not a crumb. */
  crumbs: PageCrumb[]
}

/** The way back from a detail page to its list. */
const PageBreadcrumbs = ({ crumbs }: PageBreadcrumbsProps) => (
  <nav aria-label='Breadcrumb'>
    <ol className='text-muted-foreground flex flex-wrap items-center gap-1 text-sm'>
      {crumbs.map((crumb, index) => (
        <Fragment key={crumb.href}>
          {index > 0 ? (
            <ChevronRight className='size-3.5' aria-hidden='true' />
          ) : null}
          <li>
            <Link
              href={crumb.href}
              className='hover:text-foreground transition-colors'
            >
              {crumb.label}
            </Link>
          </li>
        </Fragment>
      ))}
    </ol>
  </nav>
)

export default PageBreadcrumbs
