'use client'

import {
  type BucketObjectRow,
  shouldBypassVercelImageOptimization,
} from '@virtality/shared/utils'
import { FileIcon } from 'lucide-react'
import { isImageContentType, isVideoContentType } from './bucket-content-type'
import { BucketVideoPreview } from './bucket-video-preview'
import Image from 'next/image'

export function ObjectPreview({ object }: { object: BucketObjectRow }) {
  if (isImageContentType(object.contentType)) {
    return (
      <Image
        src={object.cdnUrl}
        alt={object.name}
        width={48}
        height={48}
        unoptimized={shouldBypassVercelImageOptimization(object.cdnUrl)}
        className='size-12 rounded-md border object-contain'
      />
    )
  }

  if (isVideoContentType(object.contentType)) {
    return <BucketVideoPreview src={object.cdnUrl} label={object.name} />
  }

  return (
    <FileIcon className='text-muted-foreground size-12' aria-hidden='true' />
  )
}
