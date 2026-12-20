import PatientDashboard from './_components/patient-dashboard'
import { PatientDashboardProvider } from '@/context/patient-dashboard-context'
import { GameSessionProvider } from '@/context/game-session-context'
import { RoomScanTourProvider } from '@/context/room-scan-tour-context'
import { ImmersiveVideoSessionProvider } from '@/context/immersive-video-session-context'

const PatientDashboardPage = async (props: {
  params: Promise<{ patientId: string }>
}) => {
  const { patientId } = await props.params

  return (
    <PatientDashboardProvider patientId={patientId}>
      <ImmersiveVideoSessionProvider>
        <GameSessionProvider>
          <RoomScanTourProvider>
            <PatientDashboard />
          </RoomScanTourProvider>
        </GameSessionProvider>
      </ImmersiveVideoSessionProvider>
    </PatientDashboardProvider>
  )
}

export default PatientDashboardPage
