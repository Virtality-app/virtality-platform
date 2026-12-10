import { cn } from '@/lib/utils'
import type { ConsoleGame } from '@/context/game-session-context'

/** The game's catalog thumbnail, or a quiet block when it has none. */
export function GameThumbnail({
  game,
  className,
}: {
  game: Pick<ConsoleGame, 'thumbnailUrl'>
  className?: string
}) {
  if (!game.thumbnailUrl) {
    return <div className={cn('bg-muted shrink-0 rounded', className)} />
  }
  return (
    // Catalog thumbnails are storage URLs outside the Next image host list.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={game.thumbnailUrl}
      alt=''
      className={cn('shrink-0 rounded object-cover', className)}
    />
  )
}
