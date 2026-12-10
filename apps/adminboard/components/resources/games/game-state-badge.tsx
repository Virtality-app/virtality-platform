'use client'

import type { GameCatalogState } from '@/lib/game-admin-row'
import { Badge } from '@virtality/ui/components/badge'
import { cn } from '@/lib/utils'

export function GameStateBadge({ state }: { state: GameCatalogState }) {
  return (
    <Badge
      data-testid='game-state-badge'
      className={cn('rounded-full px-2 py-1 font-normal')}
    >
      {state}
    </Badge>
  )
}
