'use client'

import { Loader2, Pause, Play } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'

/**
 * Pause or resume the loaded game. The label follows what the headset
 * confirmed; while a request is unanswered the button waits.
 */
export function GamePauseButton({
  className,
  paused,
  pending,
  disabled,
  onToggle,
}: {
  className?: string
  paused: boolean
  pending: boolean
  disabled: boolean
  onToggle: () => void
}) {
  const { t } = useClientT('patient-dashboard')

  return (
    <Button
      variant='primary'
      className={className}
      disabled={disabled || pending}
      aria-busy={pending}
      onClick={onToggle}
    >
      {pending ? (
        <Loader2 className='size-4 animate-spin' />
      ) : paused ? (
        <Play className='size-4' />
      ) : (
        <Pause className='size-4' />
      )}
      {paused ? t('game.resume') : t('game.pause')}
    </Button>
  )
}
