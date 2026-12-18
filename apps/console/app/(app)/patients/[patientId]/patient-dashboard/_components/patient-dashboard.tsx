'use client'
import ExerciseList from './exercise-list'
import ControlPanel from './control-panel'
import { VrAccessExpiredBanner } from './vr-access-expired-banner'
import ChartCard from './chart-card'
import SessionDialog from './session-dialog'
import QuickStartDialog from './quickstart-dialog'
import { ExerciseLibraryProvider } from '@/context/exercise-library-context'
import useIsAuthed from '@/hooks/use-is-authed'
import { usePatientDashboard } from '@/context/patient-dashboard-context'
import { useState } from 'react'
import { CastingContent } from './casting-content'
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
  // Switching headsets stops the old cast and starts one on the new headset.
  const castingKey = state.selectedDevice?.data.id ?? 'none'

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
            {showCasting ? (
              <CastingContent key={castingKey} className='min-h-0 flex-1' />
            ) : null}
          </GamePanel>
        ) : isImmersive ? (
          <ImmersiveVideoPanel className={dashboardMainClassName}>
            {showCasting ? (
              <CastingContent key={castingKey} className='min-h-0 flex-1' />
            ) : null}
          </ImmersiveVideoPanel>
        ) : showCasting ? (
          <CastingContent key={castingKey} className={dashboardMainClassName} />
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
