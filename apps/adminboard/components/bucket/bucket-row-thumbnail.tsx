import Link from 'next/link'
import { isImageContentType, isVideoContentType } from './bucket-content-type'
import { buildBucketObjectPreviewHref } from './bucket-object-preview-href'
import type { BucketBrowserRow } from './bucket-browser-row'
import { ObjectPreview } from './bucket-object-preview'
import { Folder } from 'lucide-react'

export function bucketRowPreviewHref(row: BucketBrowserRow): string | null {
  if (row.kind === 'folder') return null
  const { contentType, objectKey } = row.object
  return isImageContentType(contentType) || isVideoContentType(contentType)
    ? buildBucketObjectPreviewHref(objectKey)
    : null
}

/** The thumbnail column: a folder icon, or the object's preview. */
export function BucketRowThumbnail({ row }: { row: BucketBrowserRow }) {
  if (row.kind === 'folder') {
    return (
      <Folder className='text-muted-foreground size-8' aria-hidden='true' />
    )
  }

  const href = bucketRowPreviewHref(row)
  return href ? (
    <Link href={href} aria-label={`Preview ${row.object.name}`}>
      <ObjectPreview object={row.object} />
    </Link>
  ) : (
    <ObjectPreview object={row.object} />
  )
}
