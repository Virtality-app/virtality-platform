'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Variant C: no switch. Games sit on top as large
// picture tiles, programs stay a plain list below. One pick across both.

import { ScanLine } from 'lucide-react'
import type { HomeDashboardData } from '../use-home-dashboard-data'
import type { StartSessionPicker } from '../use-start-session-picker'
import StartSessionStep from '../start-session-step'
import HomeSectionLabel from '../home-section-label'
import { cn } from '@/lib/utils'
import { PROTOTYPE_GAMES } from './prototype-games-data'
import type { PrototypeGamePick } from './use-prototype-game-pick'
import PrototypeProgramRows from './prototype-program-rows'

const PrototypeWhatStepMixed = ({
  programs,
  picker,
  pick,
}: {
  programs: HomeDashboardData['programs']
  picker: StartSessionPicker
  pick: PrototypeGamePick
}) => (
  <StartSessionStep
    number={2}
    label='What'
    done={
      pick.isGame ? Boolean(pick.gameId) : Boolean(picker.selection.programId)
    }
  >
    <HomeSectionLabel className='px-1 text-[11px]'>Games</HomeSectionLabel>
    {PROTOTYPE_GAMES.map((game) => {
      const selected = pick.isGame && pick.gameId === game.id
      return (
        <button
          key={game.id}
          type='button'
          role='option'
          aria-selected={selected}
          onClick={() => pick.selectGame(game.id)}
          className={cn(
            'relative shrink-0 overflow-hidden rounded-lg border text-left',
            selected &&
              'border-vital-blue-700 ring-vital-blue-100 dark:border-vital-blue-500 ring-3',
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={game.thumbnailUrl}
            alt=''
            className='aspect-[21/9] w-full object-cover'
          />
          <div className='flex items-center justify-between gap-2 px-2.5 py-2 text-sm'>
            <span className='font-medium'>{game.title}</span>
            {pick.lastActivity === 'game' ? (
              <small className='text-muted-foreground text-xs'>Last used</small>
            ) : game.needsRoomScan ? (
              <ScanLine className='text-muted-foreground size-3.5' />
            ) : null}
          </div>
        </button>
      )
    })}
    <HomeSectionLabel className='mt-2 px-1 text-[11px]'>
      Programs
    </HomeSectionLabel>
    <PrototypeProgramRows programs={programs} picker={picker} pick={pick} />
  </StartSessionStep>
)

export default PrototypeWhatStepMixed
