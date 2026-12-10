'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Title line shared by the three variants.

import { format } from 'date-fns'
import { Gamepad2 } from 'lucide-react'
import { Badge } from '@virtality/ui/components/badge'
import {
  CardDescription,
  CardHeader,
  CardTitle,
} from '@virtality/ui/components/card'
import SessionStatusBadge from '../session-status-badge'
import { PROTOTYPE_GAME_SESSION as session } from './prototype-game-session-data'

const PrototypeGameSessionHeader = () => (
  <CardHeader>
    <CardTitle className='flex flex-wrap items-start justify-between gap-3'>
      <span className='flex flex-wrap items-center gap-2'>
        <Gamepad2 className='text-muted-foreground size-4' />
        <span>{session.gameTitle}</span>
        <Badge variant='secondary' className='font-normal'>
          Game
        </Badge>
      </span>
      <SessionStatusBadge status={session.status} />
    </CardTitle>
    <CardDescription>
      {format(session.startedAt, 'PPPP')} at {format(session.startedAt, 'H:mm')}
    </CardDescription>
  </CardHeader>
)

export default PrototypeGameSessionHeader
