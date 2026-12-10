'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Variant A: step 2 "What" with a Programs | Games
// switch at the top; the list below changes with it.

import type { HomeDashboardData } from '../use-home-dashboard-data'
import type { StartSessionPicker } from '../use-start-session-picker'
import StartSessionStep from '../start-session-step'
import { cn } from '@/lib/utils'
import { PROTOTYPE_GAMES, type PrototypeActivity } from './prototype-games-data'
import type { PrototypeGamePick } from './use-prototype-game-pick'
import PrototypeGameRow from './prototype-game-row'
import PrototypeProgramRows from './prototype-program-rows'

const PrototypeWhatStepTabs = ({
  programs,
  picker,
  pick,
}: {
  programs: HomeDashboardData['programs']
  picker: StartSessionPicker
  pick: PrototypeGamePick
}) => {
  const tab: PrototypeActivity = pick.activity ?? pick.lastActivity
  const tabs: { key: PrototypeActivity; label: string }[] = [
    { key: 'program', label: 'Programs' },
    { key: 'game', label: 'Games' },
  ]

  return (
    <StartSessionStep
      number={2}
      label='What'
      done={
        pick.isGame ? Boolean(pick.gameId) : Boolean(picker.selection.programId)
      }
      toolbar={
        <div className='bg-muted grid grid-cols-2 gap-1 rounded-lg p-1'>
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              type='button'
              onClick={() => pick.setActivity(key)}
              className={cn(
                'rounded-md px-2 py-1 text-sm font-medium transition-colors',
                tab === key
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      {tab === 'game' ? (
        PROTOTYPE_GAMES.map((game) => (
          <PrototypeGameRow
            key={game.id}
            game={game}
            selected={pick.isGame && pick.gameId === game.id}
            lastUsed={pick.lastActivity === 'game'}
            onSelect={() => pick.selectGame(game.id)}
          />
        ))
      ) : (
        <PrototypeProgramRows programs={programs} picker={picker} pick={pick} />
      )}
    </StartSessionStep>
  )
}

export default PrototypeWhatStepTabs
