'use client'

import type { ReactNode } from 'react'
import { Loader2, Timer } from 'lucide-react'
import { Badge } from '@virtality/ui/components/badge'
import { Button } from '@virtality/ui/components/button'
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
import { useRoomScanTour } from '@/context/room-scan-tour-context'
import { formatSessionTimer } from '@/lib/immersive-video-status'
import { GameRescanConfirmDialog } from './game-rescan-confirm-dialog'
import { GameRoomScan } from './game-room-scan'
import { GameRunList } from './game-run-list'
import { GameSummaryFigures } from './game-summary-figures'
import { GameThumbnail } from './game-thumbnail'
import { useWaitingRoomRescan } from './use-waiting-room-rescan'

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
  const {
    selectedGame,
    activeGame,
    state,
    sessionElapsedSec,
    summary,
    unload,
    closeSession,
    roomScan,
  } = useGameSessionContext()
  const game = activeGame ?? selectedGame
  const loading = state.status === 'loading'
  const unloading = state.status === 'unloading'
  const active = state.status !== 'idle'
  const roomScanTour = useRoomScanTour()
  const rescan = useWaitingRoomRescan({
    status: state.status,
    unload,
    roomScan,
  })
  const statusLabel = state.reconnecting
    ? t('game.status.reconnecting')
    : loading
      ? t('game.status.loading')
      : unloading
        ? state.unresponsive
          ? t('game.status.notResponding')
          : t('game.status.unloading')
        : state.paused
          ? state.currentRunNumber != null
            ? t('game.status.runPaused', { run: state.currentRunNumber })
            : t('game.status.paused')
          : state.currentRunNumber != null
            ? t('game.status.runInProgress', { run: state.currentRunNumber })
            : t('game.status.loaded')

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <Card className='flex flex-col'>
        <CardHeader>
          <CardTitle>
            {(active ? state.gameTitle : null) ??
              game?.title ??
              t('game.noGameSelected')}
          </CardTitle>
          <CardAction>
            {sessionElapsedSec != null ? (
              <span
                role='timer'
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
                {active ? (
                  <Badge variant='outline' aria-live='polite'>
                    {loading ? (
                      <Loader2 className='size-3 animate-spin' />
                    ) : null}
                    {statusLabel}
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>

          {game?.needsRoomScan ? (
            <GameRoomScan
              roomScan={roomScan}
              gameActive={active}
              scanDisabled={loading || unloading}
              onScan={rescan.requestScan}
              onShowGuide={roomScanTour.run ? undefined : roomScanTour.start}
            />
          ) : null}

          {unloading && state.unresponsive ? (
            <div className='flex flex-wrap items-center gap-2' role='alert'>
              <p className='text-sm'>{t('game.notRespondingHint')}</p>
              <Button size='sm' variant='outline' onClick={unload}>
                {t('game.tryAgain')}
              </Button>
              <Button size='sm' variant='outline' onClick={closeSession}>
                {t('game.endSession')}
              </Button>
            </div>
          ) : null}

          {state.runs.length > 0 ? (
            <>
              <GameSummaryFigures summary={summary} />
              <GameRunList runs={state.runs} />
            </>
          ) : state.status === 'loaded' &&
            !state.paused &&
            state.currentRunNumber == null ? (
            <p className='text-muted-foreground text-sm'>
              {t('game.waitingForRun')}
            </p>
          ) : null}
        </CardContent>
      </Card>
      <GameRescanConfirmDialog
        open={rescan.confirmOpen}
        runInProgress={state.currentRunNumber != null}
        onConfirm={rescan.confirm}
        onCancel={rescan.cancel}
      />
      {children}
    </div>
  )
}
