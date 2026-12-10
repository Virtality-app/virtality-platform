'use client'

import { useClientT } from '@/i18n/use-client-t'
import { Badge } from '@virtality/ui/components/badge'
import { cn } from '@/lib/utils'
import type { ConsoleGame } from '@/context/game-session-context'
import { GameThumbnail } from './game-thumbnail'

export function GamePickerRow({
  game,
  selected,
  onSelect,
}: {
  game: ConsoleGame
  selected: boolean
  onSelect: (gameId: string) => void
}) {
  const { t } = useClientT('patient-dashboard')

  return (
    <button
      type='button'
      onClick={() => onSelect(game.id)}
      className={cn(
        'flex w-full items-center gap-3 rounded-md px-2 py-2 text-left',
        selected && 'bg-accent',
      )}
    >
      <GameThumbnail game={game} className='size-12' />
      <div className='min-w-0 flex-1'>
        <div className='truncate text-sm font-medium'>{game.title}</div>
        {game.description ? (
          <div className='text-muted-foreground line-clamp-2 text-xs'>
            {game.description}
          </div>
        ) : null}
        {game.needsRoomScan ? (
          <Badge variant='outline' className='mt-1'>
            {t('game.needsRoomScan')}
          </Badge>
        ) : null}
      </div>
    </button>
  )
}
