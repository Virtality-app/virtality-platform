'use client'

import { Gamepad2, ScanLine } from 'lucide-react'
import type { StartSessionPicker } from './use-start-session-picker'
import { Badge } from '@virtality/ui/components/badge'
import { useClientT } from '@/i18n/use-client-t'
import StartSessionOption from './start-session-option'

/** A published Game in the picker: thumbnail, title, description, room-scan hint. */
const StartSessionGameRow = ({
  game,
  selected,
  lastUsed,
  onSelect,
}: {
  game: StartSessionPicker['games'][number]
  selected: boolean
  lastUsed: boolean
  onSelect: () => void
}) => {
  const { t } = useClientT('home')

  return (
    <StartSessionOption selected={selected} onSelect={onSelect}>
      {game.thumbnailUrl ? (
        // Catalog thumbnails come from S3, outside the Next image host list.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={game.thumbnailUrl}
          alt=''
          className='aspect-video w-16 shrink-0 rounded-md border object-cover'
        />
      ) : (
        <div className='bg-muted text-muted-foreground grid aspect-video w-16 shrink-0 place-items-center rounded-md border'>
          <Gamepad2 className='size-4' />
        </div>
      )}
      <div className='min-w-0 flex-1'>
        <div className='truncate'>{game.title}</div>
        {game.description ? (
          <small className='text-muted-foreground line-clamp-2 block text-xs'>
            {game.description}
          </small>
        ) : null}
        {game.needsRoomScan ? (
          <small className='text-muted-foreground flex items-center gap-1 text-xs'>
            <ScanLine className='size-3' /> {t('startSession.needsRoomScan')}
          </small>
        ) : null}
      </div>
      {lastUsed ? (
        <Badge
          variant='outline'
          className='border-vital-blue-100 bg-vital-blue-50 text-vital-blue-700 dark:border-vital-blue-500/20 dark:bg-vital-blue-500/10 dark:text-vital-blue-300'
        >
          {t('startSession.lastUsed')}
        </Badge>
      ) : null}
    </StartSessionOption>
  )
}

export default StartSessionGameRow
