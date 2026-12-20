'use client'

import { CircleCheck, Loader2, ScanLine, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { RoomScanView } from '@/lib/room-scan-status'

/**
 * The Room Scan section's icon tile. Green and amber report what the headset
 * said; an unknown status stays neutral.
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
  const Icon = scanning
    ? Loader2
    : view === 'found'
      ? CircleCheck
      : view === 'missing'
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
          scanning
            ? 'text-muted-foreground animate-spin'
            : view === 'found'
              ? 'text-emerald-600 dark:text-emerald-400'
              : view === 'missing'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-muted-foreground',
        )}
      />
    </span>
  )
}
