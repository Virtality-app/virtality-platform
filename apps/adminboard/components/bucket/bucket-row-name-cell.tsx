import Link from 'next/link'
import { bucketRowName, type BucketBrowserRow } from './bucket-browser-row'
import { bucketRowPreviewHref } from './bucket-row-thumbnail'

/** The name column; previewable objects link to their preview. */
export function BucketRowNameCell({ row }: { row: BucketBrowserRow }) {
  const name = bucketRowName(row)
  const href = bucketRowPreviewHref(row)

  return href ? (
    <Link
      href={href}
      className='block max-w-48 truncate font-medium hover:underline sm:max-w-xs'
      title={name}
    >
      {name}
    </Link>
  ) : (
    <div className='max-w-48 truncate font-medium sm:max-w-xs' title={name}>
      {name}
    </div>
  )
}
