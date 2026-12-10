'use client'

import { Loader2, Play, Square } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'
import type { GameSessionStatus } from '@/lib/game-session-state'

/**
 * Load and Unload. There is no end-run control: the headset runs the game
 * and its clock ends each run.
 */
export function GameTransport({
  className,
  status,
  loadEnabled,
  loadBlockedReason = null,
  onLoad,
  onUnload,
}: {
  className?: string
  status: GameSessionStatus
  /** A game is chosen and the headset gate is open. */
  loadEnabled: boolean
  /** Why Load is disabled, in words; shown beside the button. */
  loadBlockedReason?: string | null
  onLoad: () => void
  onUnload: () => void
}) {
  const { t } = useClientT('patient-dashboard')

  if (status === 'idle') {
    return (
      <>
        {!loadEnabled && loadBlockedReason ? (
          <span className='text-muted-foreground text-xs' role='status'>
            {loadBlockedReason}
          </span>
        ) : null}
        <Button
          variant='primary'
          className={className}
          disabled={!loadEnabled}
          onClick={onLoad}
        >
          <Play className='size-4' />
          {t('game.load')}
        </Button>
      </>
    )
  }

  const unloading = status === 'unloading'
  return (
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
  )
}
