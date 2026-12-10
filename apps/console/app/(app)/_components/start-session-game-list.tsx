'use client'

import { Loader2 } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'
import StartSessionGameRow from './start-session-game-row'
import type { StartSessionPicker } from './use-start-session-picker'

/** The Games tab: the patient's last game leads; an empty state when none are published. */
const StartSessionGameList = ({ picker }: { picker: StartSessionPicker }) => {
  const { t } = useClientT('home')
  const {
    games,
    gamesLoading,
    gamesError,
    gamesRetrying,
    retryGames,
    selection,
    selectGame,
    lastGameId,
  } = picker

  if (gamesLoading) return null
  if (gamesError) {
    return (
      <div className='flex flex-col items-start gap-2'>
        <p className='text-muted-foreground text-[13px]' role='alert'>
          {t('startSession.gamesError')}
        </p>
        <Button
          variant='outline'
          size='sm'
          disabled={gamesRetrying}
          aria-busy={gamesRetrying}
          onClick={retryGames}
        >
          {gamesRetrying ? <Loader2 className='animate-spin' /> : null}
          {t('startSession.gamesRetry')}
        </Button>
      </div>
    )
  }
  if (games.length === 0) {
    return (
      <p className='text-muted-foreground text-[13px]'>
        {t('startSession.noGames')}
      </p>
    )
  }

  const lastUsed = games.find((game) => game.id === lastGameId)
  const rows = [
    ...(lastUsed ? [lastUsed] : []),
    ...games.filter((game) => game.id !== lastGameId),
  ]

  return (
    <>
      {rows.map((game) => (
        <StartSessionGameRow
          key={game.id}
          game={game}
          selected={selection.gameId === game.id}
          lastUsed={game.id === lastGameId}
          onSelect={() => selectGame(game.id)}
        />
      ))}
    </>
  )
}

export default StartSessionGameList
