'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. One game as a picker option: thumbnail, title, scan note.

import { ScanLine } from 'lucide-react'
import { Badge } from '@virtality/ui/components/badge'
import StartSessionOption from '../start-session-option'
import type { PrototypeGame } from './prototype-games-data'

const PrototypeGameRow = ({
  game,
  selected,
  lastUsed,
  onSelect,
}: {
  game: PrototypeGame
  selected: boolean
  lastUsed: boolean
  onSelect: () => void
}) => (
  <StartSessionOption selected={selected} onSelect={onSelect}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img
      src={game.thumbnailUrl}
      alt=''
      className='aspect-video w-16 shrink-0 rounded-md border object-cover'
    />
    <div className='min-w-0 flex-1'>
      <div className='truncate'>{game.title}</div>
      {game.needsRoomScan ? (
        <small className='text-muted-foreground flex items-center gap-1 text-xs'>
          <ScanLine className='size-3' /> Needs a room scan
        </small>
      ) : null}
    </div>
    {lastUsed ? (
      <Badge
        variant='outline'
        className='border-vital-blue-100 bg-vital-blue-50 text-vital-blue-700 dark:border-vital-blue-500/20 dark:bg-vital-blue-500/10 dark:text-vital-blue-300'
      >
        Last used
      </Badge>
    ) : null}
  </StartSessionOption>
)

export default PrototypeGameRow
