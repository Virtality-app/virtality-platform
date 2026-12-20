'use client'

import { useMemo } from 'react'
import { createPortal } from 'react-dom'
import TourBackdrop from '@/components/guided-tour/tour-backdrop'
import TourCoachCard from '@/components/guided-tour/tour-coach-card'
import TourSpotlight from '@/components/guided-tour/tour-spotlight'
import { useTourTarget } from '@/components/guided-tour/use-tour-target'
import { useGameSessionContext } from '@/context/game-session-context'
import { useRoomScanTour } from '@/context/room-scan-tour-context'
import { useClientT } from '@/i18n/use-client-t'
import type { TourStep } from '@/lib/guided-tour'
import {
  ROOM_SCAN_TOUR_TARGETS,
  type RoomScanTourStep,
} from '@/lib/room-scan-tour'
import { RoomScanTourVideo } from './room-scan-tour-video'

const ADVANCE: Record<RoomScanTourStep, TourStep['advance']> = {
  press: { on: 'click' },
  video: { on: 'next' },
  headset: { on: 'event' },
  ready: { on: 'next' },
}

/**
 * The room scan tour's overlay: highlights Scan room, plays the guide video,
 * waits for the headset, then points at Load game. The tour moves on by
 * itself as the headset reports, so the physio only presses Scan room. It
 * hides while the room scan error dialog is open.
 */
export function RoomScanTour() {
  const { t } = useClientT('layout')
  const { run, videoUrl, skip, nextFromVideo, finish } = useRoomScanTour()
  const { roomScan } = useGameSessionContext()
  const stepId = run?.step ?? null

  const step = useMemo<TourStep | null>(
    () =>
      stepId
        ? { target: ROOM_SCAN_TOUR_TARGETS[stepId], advance: ADVANCE[stepId] }
        : null,
    [stepId],
  )
  // The video step highlights nothing.
  const highlighted = useMemo(
    () => (step && stepId !== 'video' ? [step] : null),
    [step, stepId],
  )
  const rect = useTourTarget(highlighted, 0)?.rect ?? null

  // The room scan error dialog says what went wrong; the tour waits behind it.
  if (!run || !step || roomScan.error) return null
  const isVideo = run.step === 'video'

  return createPortal(
    <>
      {isVideo ? <TourBackdrop /> : rect ? <TourSpotlight rect={rect} /> : null}
      <TourCoachCard
        tourId='roomScan'
        step={step}
        isLast={run.step === 'ready'}
        rect={isVideo ? null : rect}
        centered={isVideo}
        wide={isVideo}
        media={
          isVideo && videoUrl ? <RoomScanTourVideo src={videoUrl} /> : null
        }
        endLabel={t('tour.skip')}
        waitingLabel={t('tour.roomScan.waitingHeadset')}
        onNext={isVideo ? nextFromVideo : finish}
        onEnd={skip}
      />
    </>,
    document.body,
  )
}
