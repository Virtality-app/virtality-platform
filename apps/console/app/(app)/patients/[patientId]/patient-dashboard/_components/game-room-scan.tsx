'use client'

import {
  CirclePlay,
  Loader2,
  RefreshCw,
  RotateCcw,
  ScanLine,
} from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'
import { cn } from '@/lib/utils'
import { isRoomNotUsable } from '@/lib/room-scan-status'
import type { RoomScan } from '@/hooks/use-room-scan'
import { GameRoomScanIcon } from './game-room-scan-icon'

/**
 * The headset's room scan, for a game that needs one: what the headset last
 * said, what that means, and Rescan room once there is a scan. With no game
 * loaded and no scan, Scan room sits in the toolbar in place of Load, so this
 * section explains and offers Show me how, which starts the room scan tour.
 * With a game loaded it offers Scan room here, since the toolbar holds
 * Unload. Room access off counts as no scan: Scan room asks the headset for
 * access and opens Space Setup only if no scan turns up. While the console
 * asks the headset it says so; a headset that never answers gets Check
 * again. Only the physio scans, and only from the waiting room: `onScan`
 * asks to unload a loaded game first.
 */
export function GameRoomScan({
  className,
  roomScan,
  gameActive,
  scanDisabled,
  onScan,
  onShowGuide,
}: {
  className?: string
  roomScan: RoomScan
  /** A game is loading, loaded or unloading. */
  gameActive: boolean
  /** A load or an unload is in flight. */
  scanDisabled: boolean
  onScan: () => void
  /** Starts the room scan tour; left out while it runs. */
  onShowGuide?: () => void
}) {
  const { t } = useClientT('patient-dashboard')
  const { status, view, scanning, starting } = roomScan
  const notUsable = isRoomNotUsable(status)
  const showButton =
    !scanning && (view === 'found' || (view === 'missing' && gameActive))
  const showGuide =
    onShowGuide != null && (scanning || (view === 'missing' && !gameActive))

  const label = scanning ? t('game.scan.scanning') : t(`game.scan.${view}`)
  const hint = scanning
    ? null
    : view === 'found' && gameActive
      ? t('game.scan.foundHintLoaded')
      : t(`game.scan.${view}Hint`)

  return (
    <div
      data-tour='room-scan-status'
      className={cn('flex flex-col gap-3 rounded-lg border p-3', className)}
    >
      <div className='flex flex-wrap items-start gap-3'>
        <GameRoomScanIcon view={view} scanning={scanning} />
        <div className='flex min-w-48 flex-1 flex-col gap-0.5'>
          <p className='text-sm font-medium' aria-live='polite'>
            {label}
          </p>
          {hint ? (
            <p className='text-muted-foreground text-sm'>{hint}</p>
          ) : null}
        </div>
        {showButton ? (
          <Button
            size='sm'
            variant='outline'
            className='max-sm:w-full'
            disabled={scanDisabled || starting}
            aria-busy={starting}
            onClick={onScan}
          >
            {starting ? (
              <Loader2 className='size-4 animate-spin' />
            ) : view === 'found' ? (
              <RotateCcw className='size-4' />
            ) : (
              <ScanLine className='size-4' />
            )}
            {view === 'found' ? t('game.scan.rescan') : t('game.scan.scan')}
          </Button>
        ) : null}
        {view === 'noStatus' && !scanning ? (
          <Button
            size='sm'
            variant='outline'
            className='max-sm:w-full'
            onClick={roomScan.checkAgain}
          >
            <RefreshCw className='size-4' />
            {t('game.scan.checkAgain')}
          </Button>
        ) : null}
        {showGuide ? (
          <Button
            size='sm'
            variant='outline'
            className='max-sm:w-full'
            onClick={onShowGuide}
          >
            <CirclePlay className='size-4' />
            {t('game.scan.showMeHow')}
          </Button>
        ) : null}
      </div>
      {notUsable && !scanning ? (
        <p
          role='alert'
          className='rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100'
        >
          {t('game.scan.notUsable')}
        </p>
      ) : null}
    </div>
  )
}
