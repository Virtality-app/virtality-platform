import { CastingPanel } from '@/components/casting/casting-panel'
import { usePatientDashboard } from '@/context/patient-dashboard-context'
import { useCastingSession } from '@/hooks/use-casting-session'
import useSocketConnection from '@/hooks/use-socket-connection'

/** The casting panel for the selected headset. Opening it starts casting. */
export function CastingContent({ className }: { className?: string }) {
  const { state } = usePatientDashboard()
  const { selectedDevice } = state
  const { connected } = useSocketConnection({ device: selectedDevice })
  const { status, videoRef, retry } = useCastingSession(
    selectedDevice,
    connected,
  )

  return (
    <CastingPanel
      className={className}
      connected={connected}
      status={status}
      videoRef={videoRef}
      onRetry={retry}
    />
  )
}
