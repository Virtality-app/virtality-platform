'use client'

import { useClientT } from '@/i18n/use-client-t'
import type { GameRowSummary } from '@/lib/session-list-row'

/** "3 runs · best 420", or "No runs" for a session nobody took position in. */
const GameSessionRowSummary = ({ game }: { game: GameRowSummary }) => {
  const { t } = useClientT('patients')
  const text =
    game.runCount === 0
      ? t('session.game.noRuns')
      : [
          t('session.game.runsCount', { count: game.runCount }),
          game.bestScore == null
            ? null
            : t('session.game.bestScoreShort', { score: game.bestScore }),
        ]
          .filter(Boolean)
          .join(' · ')
  return <span className='text-muted-foreground pl-6 text-xs'>{text}</span>
}

export default GameSessionRowSummary
