'use client'

import { Gamepad2 } from 'lucide-react'
import { useClientT } from '@/i18n/use-client-t'
import { cn } from '@/lib/utils'

/** Marks a home dashboard entry as a Game Session rather than a program. */
const GameSessionMark = ({ className }: { className?: string }) => {
  const { t } = useClientT('home')
  const label = t('sessions.game')
  return (
    <Gamepad2
      role='img'
      aria-label={label}
      className={cn('text-muted-foreground size-3.5 shrink-0', className)}
    >
      <title>{label}</title>
    </Gamepad2>
  )
}

export default GameSessionMark
