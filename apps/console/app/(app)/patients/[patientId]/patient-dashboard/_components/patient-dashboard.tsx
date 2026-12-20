'use client'
import ExerciseList from './exercise-list'
import ControlPanel from './control-panel'
import { VrAccessExpiredBanner } from './vr-access-expired-banner'
import ChartCard from './chart-card'
import SessionDialog from './session-dialog'
import QuickStartDialog from './quickstart-dialog'
import { ExerciseLibraryProvider } from '@/context/exercise-library-context'
import useIsAuthed from '@/hooks/use-is-authed'
import { useCastingHandshake } from '@/hooks/use-casting-handshake'
import { usePatientDashboard } from '@/context/patient-dashboard-context'
import useSocketConnection from '@/hooks/use-socket-connection'
import { useState } from 'react'
import { trackAnalyticsEvent } from '@/lib/analytics-contract'
import useNow from '@/hooks/use-now'
import { CastingPanel } from '@/components/casting/casting-panel'
import { GamePanel } from './game-panel'
import { ImmersiveVideoPanel } from './immersive-video-panel'
import { PatientDashboardVideoDialogs } from './patient-dashboard-video-dialogs'
import { RoomScanTour } from '@/components/room-scan-tour/room-scan-tour'
import { RoomScanErrorDialog } from './room-scan-error-dialog'
import {
  dashboardChartClassName,
  dashboardExerciseListClassName,
  dashboardGridClassName,
  dashboardMainClassName,
  dashboardPanelClassName,
} from './patient-dashboard-grid'

const PatientDashboard = () => {
  useIsAuthed()
  const [showCasting, setShowCasting] = useState(false)
  const { state } = usePatientDashboard()
  const isImmersive = state.selectedMode === 'immersive'
  const isGame = state.selectedMode === 'game'

  return (
    <div className='min-h-screen-with-nav flex justify-center'>
      <div
        className={dashboardGridClassName({
          hideExerciseList: isImmersive || isGame,
        })}
      >
        <div className={dashboardPanelClassName}>
          <VrAccessExpiredBanner />
          <ControlPanel
            showCasting={showCasting}
            setShowCasting={setShowCasting}
          />
        </div>

        {isImmersive || isGame ? null : (
          <ExerciseList className={dashboardExerciseListClassName} />
        )}

        {isGame ? (
          <GamePanel className={dashboardMainClassName}>
            {showCasting ? <CastingContent className='min-h-0 flex-1' /> : null}
          </GamePanel>
        ) : isImmersive ? (
          <ImmersiveVideoPanel className={dashboardMainClassName}>
            {showCasting ? <CastingContent className='min-h-0 flex-1' /> : null}
          </ImmersiveVideoPanel>
        ) : showCasting ? (
          <CastingContent className={dashboardMainClassName} />
        ) : (
          <ChartCard className={dashboardChartClassName} />
        )}

        <SessionDialog />
        <PatientDashboardVideoDialogs />
        <RoomScanTour />
        <RoomScanErrorDialog />
        <ExerciseLibraryProvider>
          <QuickStartDialog />
        </ExerciseLibraryProvider>
      </div>
    </div>
  )
}

export default PatientDashboard

function CastingContent({ className }: { className?: string }) {
  const { state } = usePatientDashboard()
  const { ts, now, setNow } = useNow()
  const { selectedDevice } = state
  const { connected } = useSocketConnection({ device: selectedDevice })

  const { startCasting, stopCasting, videoRef, status } = useCastingHandshake(
    selectedDevice?.socket ?? null,
  )

  const handleStartCasting = () => {
    if (!selectedDevice) return
    setNow(now())
    startCasting()
    trackAnalyticsEvent('casting_started', {
      enabled: true,
      device_id: selectedDevice.data.id,
    })
  }

  const handleStopCasting = () => {
    if (!selectedDevice) return
    const endedAt = now()
    stopCasting()
    trackAnalyticsEvent('casting_stopped', {
      enabled: false,
      duration_sec: (endedAt - ts.current) / 1000,
      device_id: selectedDevice.data.id,
    })
  }

  return (
    <CastingPanel
      className={className}
      connected={connected}
      status={status}
      videoRef={videoRef}
      onStartCasting={handleStartCasting}
      onStopCasting={handleStopCasting}
    />
  )
}
