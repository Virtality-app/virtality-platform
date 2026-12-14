'use client'

import { Loader2, ScanLine } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'
import { cn } from '@/lib/utils'
import { isRoomNotUsable } from '@/lib/room-scan-status'
import type { RoomScan } from '@/hooks/use-room-scan'

/**
 * The headset's room scan, for a game that needs one: what the headset last
 * said, and Scan room, Rescan, or Allow room access when the headset has no
 * room access. That one asks the headset for access and opens Space Setup
 * only if no scan turns up: clearing the app's data turns access off and
 * leaves the scan. With no answer from the headset there is nothing to
 * press. Only the physio scans, and only from the waiting room: `onScan` asks
 * to unload a loaded game first.
 */
export function GameRoomScan({
  className,
  roomScan,
  scanDisabled,
  onScan,
}: {
  className?: string
  roomScan: RoomScan
  /** A load or an unload is in flight. */
  scanDisabled: boolean
  onScan: () => void
}) {
  const { t } = useClientT('patient-dashboard')
  const { status, view, scanning, starting } = roomScan
  const notUsable = isRoomNotUsable(status)

  const label =
    view === 'found'
      ? t('game.scan.found')
      : view === 'missing'
        ? status?.access === false
          ? t('game.scan.noAccess')
          : t('game.scan.missing')
        : t('game.scan.unknown')

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className='flex flex-wrap items-center gap-2'>
        <ScanLine className='text-muted-foreground size-4' />
        <span className='text-sm' aria-live='polite'>
          {scanning ? t('game.scan.scanning') : label}
        </span>
        {scanning ? (
          <Loader2 className='text-muted-foreground size-4 animate-spin' />
        ) : view === 'unknown' ? null : (
          <Button
            size='sm'
            variant='outline'
            className='ml-auto'
            disabled={scanDisabled || starting}
            aria-busy={starting}
            onClick={onScan}
          >
            {starting ? <Loader2 className='size-4 animate-spin' /> : null}
            {view === 'found'
              ? t('game.scan.rescan')
              : status?.access === false
                ? t('game.scan.allowAccess')
                : t('game.scan.scan')}
          </Button>
        )}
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
