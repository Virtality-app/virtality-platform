'use client'

import { Loader2, RotateCcw, ScanLine } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'
import { cn } from '@/lib/utils'
import { isRoomNotUsable } from '@/lib/room-scan-status'
import type { RoomScan } from '@/hooks/use-room-scan'
import { GameRoomScanIcon } from './game-room-scan-icon'

/**
 * The headset's room scan, for a game that needs one: what the headset last
 * said, what that means, and Rescan room once there is a scan. With no game
 * loaded and no scan, Scan room and Allow room access sit in the toolbar in
 * place of Load, so this section only explains. With a game loaded it offers
 * them here, since the toolbar holds Unload. Allow room access asks the
 * headset for access and opens Space Setup only if no scan turns up: clearing
 * the app's data turns access off and leaves the scan. With no answer from
 * the headset there is nothing to press. Only the physio scans, and only from
 * the waiting room: `onScan` asks to unload a loaded game first.
 */
export function GameRoomScan({
  className,
  roomScan,
  gameActive,
  scanDisabled,
  onScan,
}: {
  className?: string
  roomScan: RoomScan
  /** A game is loading, loaded or unloading. */
  gameActive: boolean
  /** A load or an unload is in flight. */
  scanDisabled: boolean
  onScan: () => void
}) {
  const { t } = useClientT('patient-dashboard')
  const { status, view, scanning, starting } = roomScan
  const noAccess = view === 'missing' && status?.access === false
  const notUsable = isRoomNotUsable(status)
  const showButton =
    !scanning && (view === 'found' || (view === 'missing' && gameActive))

  const label = scanning
    ? t('game.scan.scanning')
    : view === 'found'
      ? t('game.scan.found')
      : noAccess
        ? t('game.scan.noAccess')
        : view === 'missing'
          ? t('game.scan.missing')
          : t('game.scan.unknown')
  const hint = scanning
    ? null
    : view === 'found'
      ? gameActive
        ? t('game.scan.foundHintLoaded')
        : t('game.scan.foundHint')
      : noAccess
        ? t('game.scan.noAccessHint')
        : view === 'missing'
          ? t('game.scan.missingHint')
          : t('game.scan.unknownHint')

  return (
    <div className={cn('flex flex-col gap-3 rounded-lg border p-3', className)}>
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
            {view === 'found'
              ? t('game.scan.rescan')
              : noAccess
                ? t('game.scan.allowAccess')
                : t('game.scan.scan')}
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
