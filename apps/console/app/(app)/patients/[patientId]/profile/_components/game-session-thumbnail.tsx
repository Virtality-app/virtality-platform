import { Gamepad2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const FRAME =
  'aspect-video w-full max-w-sm rounded-lg border md:justify-self-end'

/** The game's thumbnail, or a quiet placeholder when there is none to show. */
const GameSessionThumbnail = ({
  thumbnailUrl,
}: {
  thumbnailUrl: string | null
}) => {
  if (thumbnailUrl) {
    return (
      // Catalog thumbnails are CDN URLs outside the Next image host list.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={thumbnailUrl} alt='' className={cn(FRAME, 'object-cover')} />
    )
  }
  return (
    <div
      aria-hidden
      data-testid='game-thumbnail-placeholder'
      className={cn(FRAME, 'bg-muted flex items-center justify-center')}
    >
      <Gamepad2 className='text-muted-foreground size-8' />
    </div>
  )
}

export default GameSessionThumbnail
