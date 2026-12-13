'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'

/**
 * Asked when the physio presses Rescan with a game loaded: scans happen only
 * in the waiting room, so the game has to be unloaded first.
 */
export function GameRescanConfirmDialog({
  open,
  runInProgress,
  onConfirm,
  onCancel,
}: {
  open: boolean
  /** A run is going: it will be saved as cut short. */
  runInProgress: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const { t } = useClientT('patient-dashboard')
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? undefined : onCancel())}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('game.scan.leaveGame.title')}</DialogTitle>
          <DialogDescription>
            {t('game.scan.leaveGame.description')}
            {runInProgress
              ? ` ${t('game.scan.leaveGame.runInProgress')}`
              : null}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant='destructive' onClick={onConfirm}>
            {t('game.scan.leaveGame.confirm')}
          </Button>
          <Button variant='primary' onClick={onCancel}>
            {t('game.scan.leaveGame.cancel')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
