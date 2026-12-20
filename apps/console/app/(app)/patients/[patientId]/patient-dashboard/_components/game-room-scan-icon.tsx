'use client'

import { CircleCheck, Loader2, ScanLine, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { RoomScanView } from '@/lib/room-scan-status'

/**
 * The Room Scan section's icon tile. Green and amber report what the headset
 * said, or that it did not answer; a spinner while scanning or checking.
 */
export function GameRoomScanIcon({
  className,
  view,
  scanning,
}: {
  className?: string
  view: RoomScanView
  scanning: boolean
}) {
  const busy = scanning || view === 'checking'
  const warn = view === 'missing' || view === 'noStatus'
  const Icon = busy
    ? Loader2
    : view === 'found'
      ? CircleCheck
      : warn
        ? TriangleAlert
        : ScanLine
  return (
    <span
      aria-hidden
      className={cn(
        'bg-muted flex size-8 shrink-0 items-center justify-center rounded-md',
        className,
      )}
    >
      <Icon
        className={cn(
          'size-4',
          busy
            ? 'text-muted-foreground animate-spin'
            : view === 'found'
              ? 'text-emerald-600 dark:text-emerald-400'
              : warn
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-muted-foreground',
        )}
      />
    </span>
  )
}
