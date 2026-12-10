'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Variant B, step 3: the programs or the games,
// depending on the kind picked in step 2.

import type { HomeDashboardData } from '../use-home-dashboard-data'
import type { StartSessionPicker } from '../use-start-session-picker'
import StartSessionStep from '../start-session-step'
import { PROTOTYPE_GAMES } from './prototype-games-data'
import type { PrototypeGamePick } from './use-prototype-game-pick'
import PrototypeGameRow from './prototype-game-row'
import PrototypeProgramRows from './prototype-program-rows'

const PrototypeChooseStep = ({
  programs,
  picker,
  pick,
}: {
  programs: HomeDashboardData['programs']
  picker: StartSessionPicker
  pick: PrototypeGamePick
}) => (
  <StartSessionStep
    number={3}
    label={pick.isGame ? 'Game' : 'Program'}
    done={
      pick.isGame ? Boolean(pick.gameId) : Boolean(picker.selection.programId)
    }
  >
    {pick.isGame ? (
      PROTOTYPE_GAMES.map((game) => (
        <PrototypeGameRow
          key={game.id}
          game={game}
          selected={pick.gameId === game.id}
          lastUsed={pick.lastActivity === 'game'}
          onSelect={() => pick.selectGame(game.id)}
        />
      ))
    ) : (
      <PrototypeProgramRows programs={programs} picker={picker} pick={pick} />
    )}
  </StartSessionStep>
)

export default PrototypeChooseStep
