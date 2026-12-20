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
import { useGameSessionContext } from '@/context/game-session-context'
import { useRoomScanTour } from '@/context/room-scan-tour-context'
import { useClientT } from '@/i18n/use-client-t'
import type { RoomScanError } from '@/hooks/use-room-scan'

/** The copy key under `game.scan.error` for each error. */
function errorKey(error: RoomScanError): string {
  return error.kind === 'loadRefused'
    ? `room.${error.problem ?? 'notUsable'}`
    : error.kind
}

/** What the dialog's main button does, if anything beyond closing it. */
type ErrorAction = 'checkAgain' | 'showMeHow' | 'scan' | null

function errorAction(error: RoomScanError, tourRunning: boolean): ErrorAction {
  if (error.kind === 'noStatus') return 'checkAgain'
  const noScan =
    error.kind === 'noScanSaved' ||
    (error.kind === 'loadRefused' && error.problem === 'noScan')
  // A running tour is already back on Scan room.
  if (noScan) return tourRunning ? null : 'showMeHow'
  if (error.kind === 'loadRefused' && error.problem === 'noRoomAccess') {
    return 'scan'
  }
  return null
}

/**
 * What went wrong with the room scan, and what to do about it: the headset
 * did not answer, was busy, closed Space Setup without a scan, never
 * reported its room scan, or refused to load the game for the room.
 */
export function RoomScanErrorDialog() {
  const { t } = useClientT('patient-dashboard')
  const { roomScan } = useGameSessionContext()
  const tour = useRoomScanTour()
  const { error, dismissError } = roomScan
  if (!error) return null

  const key = errorKey(error)
  const action = errorAction(error, tour.run != null)
  const run = () => {
    dismissError()
    if (action === 'checkAgain') roomScan.checkAgain()
    else if (action === 'showMeHow') tour.start()
    else if (action === 'scan') roomScan.startScan()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && dismissError()}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t(`game.scan.error.${key}.title`)}</DialogTitle>
          <DialogDescription>
            {t(`game.scan.error.${key}.body`)}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          {action ? (
            <>
              <Button variant='outline' onClick={dismissError}>
                {t('game.scan.error.close')}
              </Button>
              <Button variant='primary' onClick={run}>
                {t(`game.scan.error.action.${action}`)}
              </Button>
            </>
          ) : (
            <Button variant='primary' onClick={dismissError}>
              {t('game.scan.error.ok')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
