'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Footer of the picker: summary line and Launch / Load game.

import { Gamepad2, Play } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import type { PrototypeGamePick } from './use-prototype-game-pick'

const PrototypeLaunchBar = ({ pick }: { pick: PrototypeGamePick }) => (
  <div className='flex flex-wrap items-center justify-between gap-4 border-t pt-5'>
    <p className='text-muted-foreground text-[13px]' aria-live='polite'>
      {pick.chosen.join(' · ')}
      {pick.missing ? (
        <>
          {pick.chosen.length ? ' · ' : ''}
          <b className='text-foreground font-medium'>{pick.missing}</b>
        </>
      ) : null}
    </p>
    <Button
      variant='primary'
      size='lg'
      disabled={!pick.canLaunch}
      onClick={pick.launch}
    >
      {pick.isGame ? <Gamepad2 /> : <Play className='fill-current' />}
      {pick.isGame ? 'Load game' : 'Launch'}
    </Button>
  </div>
)

export default PrototypeLaunchBar
