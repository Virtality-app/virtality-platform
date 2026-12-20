'use client'

import { Loader2, Play, Square } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'
import type { GameSessionStatus } from '@/lib/game-session-state'
import { GamePauseButton } from './game-pause-button'
import { GameScanButton, type GameScanAction } from './game-scan-button'

/**
 * Load, Pause/Resume and Unload. There is no end-run control: the headset
 * runs the game and its clock ends each run. While the chosen game waits for
 * a room scan, Scan room stands in for Load.
 */
export function GameTransport({
  className,
  status,
  loadEnabled,
  checking = false,
  loadHintId,
  scan = null,
  onLoad,
  onUnload,
  paused = false,
  pausePending = false,
  pauseEnabled = false,
  onPauseToggle,
}: {
  className?: string
  status: GameSessionStatus
  /** A game is chosen and the headset gate is open. */
  loadEnabled: boolean
  /** Waiting for the headset to say whether it has a room scan. */
  checking?: boolean
  /** The id of the line that says why Load is held back, when there is one. */
  loadHintId?: string
  /** Shown in place of Load while the chosen game waits for a room scan. */
  scan?: GameScanAction | null
  onLoad: () => void
  onUnload: () => void
  /** The headset confirmed a pause. */
  paused?: boolean
  pausePending?: boolean
  pauseEnabled?: boolean
  onPauseToggle?: () => void
}) {
  const { t } = useClientT('patient-dashboard')

  if (status === 'idle') {
    if (scan) {
      return (
        <GameScanButton
          className={className}
          scan={scan}
          describedBy={loadHintId}
        />
      )
    }
    return (
      <Button
        variant='primary'
        className={className}
        data-tour='game-load'
        disabled={!loadEnabled || checking}
        aria-busy={checking}
        aria-describedby={loadHintId}
        onClick={onLoad}
      >
        {checking ? (
          <Loader2 className='size-4 animate-spin' />
        ) : (
          <Play className='size-4' />
        )}
        {checking ? t('game.scan.checkingShort') : t('game.load')}
      </Button>
    )
  }

  const unloading = status === 'unloading'
  const loaded = status === 'loaded' || unloading
  return (
    <>
      {loaded && onPauseToggle ? (
        <GamePauseButton
          className={className}
          paused={paused}
          pending={pausePending}
          disabled={!pauseEnabled}
          onToggle={onPauseToggle}
        />
      ) : null}
      <Button
        variant='destructive'
        className={className}
        disabled={unloading}
        aria-busy={unloading}
        onClick={onUnload}
      >
        {unloading ? (
          <Loader2 className='size-4 animate-spin' />
        ) : (
          <Square className='size-4 fill-current' />
        )}
        {unloading ? t('game.unloading') : t('game.unload')}
      </Button>
    </>
  )
}
