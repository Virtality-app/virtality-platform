'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Game Session detail in the Sessions tab, three
// layouts switchable by `?variant=A|B|C`, all on one fake session.

import PrototypeSwitcher from '@/components/prototype/prototype-switcher'
import { PROTOTYPE_SESSION_VARIANTS } from './prototype-game-session-data'
import PrototypeGameSessionClassic from './prototype-game-session-classic'
import PrototypeGameSessionMetrics from './prototype-game-session-metrics'
import PrototypeGameSessionTimeline from './prototype-game-session-timeline'

const PrototypeGameSession = ({ variant }: { variant: string }) => (
  <div className='flex flex-1 flex-col'>
    {variant === 'B' ? (
      <PrototypeGameSessionMetrics />
    ) : variant === 'C' ? (
      <PrototypeGameSessionTimeline />
    ) : (
      <PrototypeGameSessionClassic />
    )}
    <PrototypeSwitcher
      variants={PROTOTYPE_SESSION_VARIANTS}
      current={variant}
    />
  </div>
)

export default PrototypeGameSession
