'use client'

import { useState } from 'react'
import { ChevronsUpDown } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@virtality/ui/components/popover'
import { useClientT } from '@/i18n/use-client-t'
import { cn } from '@/lib/utils'
import { useGameSessionContext } from '@/context/game-session-context'
import { isGameSessionActive } from '@/lib/game-session-state'
import { GamePickerRow } from './game-picker-row'

/** Chooses which published **Game** to load. Locked once one is loading or loaded. */
export function GamePicker({ className }: { className?: string }) {
  const { t } = useClientT('patient-dashboard')
  const {
    games,
    gamesLoading,
    gamesError,
    refetchGames,
    selectedGame,
    setSelectedGameId,
    state,
  } = useGameSessionContext()
  const [open, setOpen] = useState(false)
  const locked = isGameSessionActive(state.status)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          role='combobox'
          disabled={locked}
          className={cn(
            'hover:bg-card justify-start dark:border-zinc-600',
            className,
          )}
        >
          <span className='min-w-5 flex-1 overflow-hidden text-left text-ellipsis'>
            {selectedGame?.title ?? t('game.selectGame')}
          </span>
          <ChevronsUpDown className='opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-(--radix-popover-trigger-width) min-w-72 p-1'>
        {gamesLoading ? (
          <p className='text-muted-foreground p-3 text-sm' role='status'>
            {t('game.loadingGames')}
          </p>
        ) : gamesError ? (
          <div className='flex flex-col items-start gap-2 p-3' role='alert'>
            <p className='text-sm'>{t('game.loadFailed')}</p>
            <Button size='sm' variant='outline' onClick={refetchGames}>
              {t('game.retry')}
            </Button>
          </div>
        ) : games.length === 0 ? (
          <p className='text-muted-foreground p-3 text-sm'>
            {t('game.noGames')}
          </p>
        ) : (
          games.map((game) => (
            <GamePickerRow
              key={game.id}
              game={game}
              selected={selectedGame?.id === game.id}
              onSelect={(gameId) => {
                setSelectedGameId(gameId)
                setOpen(false)
              }}
            />
          ))
        )}
      </PopoverContent>
    </Popover>
  )
}
