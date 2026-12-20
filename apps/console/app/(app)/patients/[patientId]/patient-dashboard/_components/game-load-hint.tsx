'use client'

import { Info } from 'lucide-react'
import { cn } from '@/lib/utils'

/** The id the Games toolbar's Load or Scan button points to for its reason. */
export const GAME_LOAD_HINT_ID = 'game-load-hint'

/**
 * Why Load is held back, on its own line under the Games toolbar, set below
 * the button it explains.
 */
export function GameLoadHint({
  className,
  reason,
}: {
  className?: string
  reason: string
}) {
  return (
    <p
      id={GAME_LOAD_HINT_ID}
      role='status'
      className={cn(
        'text-muted-foreground flex basis-full items-start gap-1.5 text-sm sm:justify-end',
        className,
      )}
    >
      <Info className='mt-0.5 size-4 shrink-0' aria-hidden />
      <span>{reason}</span>
    </p>
  )
}
