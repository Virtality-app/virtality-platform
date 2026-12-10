'use client'

import { useClientT } from '@/i18n/use-client-t'
import StartSessionGameRow from './start-session-game-row'
import type { StartSessionPicker } from './use-start-session-picker'

/** The Games tab: the patient's last game leads; an empty state when none are published. */
const StartSessionGameList = ({ picker }: { picker: StartSessionPicker }) => {
  const { t } = useClientT('home')
  const { games, gamesLoading, selection, selectGame, lastGameId } = picker

  if (gamesLoading) return null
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
