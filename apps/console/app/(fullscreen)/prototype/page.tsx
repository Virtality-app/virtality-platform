// PROTOTYPE: do not merge as is. The Console as one sentence, with no sidebar:
// "Jordan plays Plank Object Catcher on Headset 1". Tap a word to change it,
// then Start. Headsets and sessions are simulated. Chosen from six versions on
// the branch `steliospnev/prototype-fast-session-start`.
import PrototypeApp from './_components/prototype-app'

export default async function PrototypePage({
  searchParams,
}: {
  searchParams: Promise<{
    patient?: string
    session?: string
    guide?: string
  }>
}) {
  const { patient, session, guide } = await searchParams
  return (
    <PrototypeApp
      patientId={patient}
      sessionId={session}
      guideAgain={guide === '1'}
    />
  )
}
