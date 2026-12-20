'use client'

import { BucketVideoPreview } from '@/components/bucket/bucket-video-preview'
import { Play } from 'lucide-react'

/** A still from the guide's video. Pressing it opens the player. */
export function GameGuideThumbnail({
  src,
  title,
  onPlay,
}: {
  src: string
  title: string
  onPlay: () => void
}) {
  return (
    <button
      type='button'
      onClick={onPlay}
      aria-label={`Play the ${title} guide video`}
      className='group bg-media focus-visible:ring-ring relative block aspect-video w-28 overflow-hidden rounded-md border focus-visible:ring-2 focus-visible:outline-none'
    >
      {/* `#t=1` shows a frame from one second in, not the first black one. */}
      <BucketVideoPreview src={`${src}#t=1`} label='' fill />
      <span className='absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/40'>
        <Play className='size-6 fill-white text-white' aria-hidden='true' />
      </span>
    </button>
  )
}
