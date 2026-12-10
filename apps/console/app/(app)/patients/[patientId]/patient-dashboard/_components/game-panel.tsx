'use client'

import type { ReactNode } from 'react'
import { Loader2, Timer } from 'lucide-react'
import { Badge } from '@virtality/ui/components/badge'
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '@virtality/ui/components/card'
import { useClientT } from '@/i18n/use-client-t'
import { cn } from '@/lib/utils'
import { useGameSessionContext } from '@/context/game-session-context'
import { formatSessionTimer } from '@/lib/immersive-video-status'
import { GameRunList } from './game-run-list'
import { GameSummaryFigures } from './game-summary-figures'
import { GameThumbnail } from './game-thumbnail'

/**
 * The Games mode view: the chosen game, and while one is loaded the session
 * timer, the run in progress and the finished runs. Only what the headset
 * has confirmed is shown as loaded.
 */
export function GamePanel({
  className,
  children,
}: {
  className?: string
  children?: ReactNode
}) {
  const { t } = useClientT('patient-dashboard')
  const { selectedGame, activeGame, state, sessionElapsedSec, summary } =
    useGameSessionContext()
  const game = activeGame ?? selectedGame
  const loading = state.status === 'loading'
  const unloading = state.status === 'unloading'
  const active = state.status !== 'idle'

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <Card className='flex flex-col'>
        <CardHeader>
          <CardTitle>{game?.title ?? t('game.noGameSelected')}</CardTitle>
          <CardAction>
            {sessionElapsedSec != null ? (
              <span
                aria-label={t('game.sessionTime')}
                className='text-muted-foreground flex items-center gap-1 text-sm tabular-nums'
              >
                <Timer className='size-4' />
                {formatSessionTimer(sessionElapsedSec)}
              </span>
            ) : null}
          </CardAction>
        </CardHeader>
        <CardContent className='flex flex-col gap-3'>
          <div className='flex items-start gap-3'>
            {game ? <GameThumbnail game={game} className='size-16' /> : null}
            <div className='flex min-w-0 flex-col gap-2'>
              {game?.description ? (
                <p className='text-muted-foreground text-sm'>
                  {game.description}
                </p>
              ) : null}
              <div className='flex flex-wrap items-center gap-2'>
                {game?.needsRoomScan ? (
                  <Badge variant='outline'>{t('game.needsRoomScan')}</Badge>
                ) : null}
                {active ? (
                  <Badge variant='outline' aria-live='polite'>
                    {loading ? (
                      <Loader2 className='size-3 animate-spin' />
                    ) : null}
                    {loading
                      ? t('game.status.loading')
                      : unloading
                        ? t('game.status.unloading')
                        : state.currentRunNumber != null
                          ? t('game.status.runInProgress', {
                              run: state.currentRunNumber,
                            })
                          : t('game.status.loaded')}
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>

          {state.runs.length > 0 ? (
            <>
              <GameSummaryFigures summary={summary} />
              <GameRunList runs={state.runs} />
            </>
          ) : state.status === 'loaded' ? (
            <p className='text-muted-foreground text-sm'>
              {t('game.waitingForRun')}
            </p>
          ) : null}
        </CardContent>
      </Card>
      {children}
    </div>
  )
}
