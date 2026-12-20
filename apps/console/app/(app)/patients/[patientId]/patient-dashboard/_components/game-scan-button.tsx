'use client'

import { Loader2, ScanLine } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'

/** The toolbar's Scan room, shown in place of Load while a game waits for a scan. */
export type GameScanAction = {
  /** Room access is off: the button asks for it instead. */
  needsAccess: boolean
  /** Asked the headset to open Space Setup; no answer yet. */
  starting: boolean
  /** Space Setup is open in the headset. */
  scanning: boolean
  disabled: boolean
  onScan: () => void
}

export function GameScanButton({
  className,
  scan,
  describedBy,
}: {
  className?: string
  scan: GameScanAction
  describedBy?: string
}) {
  const { t } = useClientT('patient-dashboard')
  const busy = scan.starting || scan.scanning
  return (
    <Button
      variant='primary'
      className={className}
      disabled={scan.disabled || busy}
      aria-busy={busy}
      aria-describedby={describedBy}
      onClick={scan.onScan}
    >
      {busy ? (
        <Loader2 className='size-4 animate-spin' />
      ) : (
        <ScanLine className='size-4' />
      )}
      {scan.scanning
        ? t('game.scan.scanningShort')
        : scan.needsAccess
          ? t('game.scan.allowAccess')
          : t('game.scan.scan')}
    </Button>
  )
}
