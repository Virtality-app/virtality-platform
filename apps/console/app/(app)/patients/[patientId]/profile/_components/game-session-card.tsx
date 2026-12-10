'use client'

import { Badge } from '@virtality/ui/components/badge'
import { Button } from '@virtality/ui/components/button'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@virtality/ui/components/card'
import { Separator } from '@virtality/ui/components/separator'
import { format } from 'date-fns'
import { Gamepad2, MoveLeft } from 'lucide-react'
import { motion } from 'motion/react'
import type { GameRun, SessionGame } from '@virtality/db'
import type { ExtendedPatientSession } from '@/types/models'
import { useClientT } from '@/i18n/use-client-t'
import { useDateFnsLocale } from '@/hooks/use-date-fns-locale'
import { getGameSessionFigures } from '@/lib/game-session-display'
import { getClinicalHistorySessionDate } from '@/lib/session-history'
import { getSessionDurationMinutes } from '@/lib/session-metrics'
import SessionStatusBadge from './session-status-badge'
import GameSessionDetails from './game-session-details'
import GameSessionRunsTable from './game-session-runs-table'
import GameSessionThumbnail from './game-session-thumbnail'
import { useGameSessionCatalogGame } from './use-game-session-catalog-game'

interface GameSessionCardProps {
  session: ExtendedPatientSession
  /** `null` when the session has no game record: shown as an empty session. */
  game: (SessionGame & { runs: GameRun[] }) | null
  onBack: (value: string) => void
}

/**
 * The detail card for a Game Session, in the Immersive Session card's shape:
 * the game, how long it ran and how it ended, then every Game Run. It has no
 * chart, exercise table or notes.
 */
const GameSessionCard = ({ session, game, onBack }: GameSessionCardProps) => {
  const { t } = useClientT(['patients', 'common'])
  const locale = useDateFnsLocale()
  const { thumbnailUrl, inCatalog } = useGameSessionCatalogGame(
    game?.gameId ?? null,
  )
  const date =
    getClinicalHistorySessionDate(session) ?? new Date(session.createdAt)
  const figures = getGameSessionFigures(game?.runs ?? [])

  return (
    <motion.div
      key={session.id}
      initial={{ x: 300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className='flex flex-1 flex-col rounded-xl'
    >
      <Card className='flex-1 p-6'>
        <CardHeader>
          <CardTitle className='flex flex-wrap items-start justify-between gap-3'>
            <span className='flex flex-wrap items-center gap-2'>
              <Gamepad2 aria-hidden className='text-muted-foreground size-4' />
              <span>{game?.gameTitle ?? t('session.game.unknownTitle')}</span>
              <Badge variant='secondary' className='font-normal'>
                {t('session.game.badge')}
              </Badge>
              {inCatalog || !game ? null : (
                <Badge variant='outline' className='font-normal'>
                  {t('session.game.notInCatalog')}
                </Badge>
              )}
            </span>
            <SessionStatusBadge status={session.status} />
          </CardTitle>
          <CardDescription>
            {t('session.dateAtTime', {
              date: format(date, 'PPPP', { locale }),
              time: format(date, 'H:mm'),
            })}
          </CardDescription>
        </CardHeader>
        <div className='flex flex-1 flex-col space-y-6'>
          <Separator />
          <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
            <GameSessionDetails
              endReason={game?.endReason ?? null}
              figures={figures}
              durationMin={getSessionDurationMinutes(session)}
            />
            <GameSessionThumbnail thumbnailUrl={thumbnailUrl} />
          </div>
          <GameSessionRunsTable runs={game?.runs ?? []} />
        </div>
        <Button onClick={() => onBack('')} className='w-fit'>
          <MoveLeft /> {t('btn.back', { ns: 'common' })}
        </Button>
      </Card>
    </motion.div>
  )
}

export default GameSessionCard
