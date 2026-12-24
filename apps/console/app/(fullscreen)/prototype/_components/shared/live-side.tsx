// PROTOTYPE: throwaway. Next to the controls: the headset's picture when
// casting, and the rest of the program.
import Cover from './cover'
import LiveCast from './live-cast'
import LiveSteps from './live-steps'
import type { Session } from './types'

const LiveSide = ({
  session,
  online,
  casting,
}: {
  session: Session
  online: boolean
  casting: boolean
}) => {
  const { activity } = session
  return (
    <div className='flex min-w-0 flex-col gap-6'>
      {casting ? (
        <LiveCast session={session} online={online} />
      ) : activity.steps.length ? null : (
        <Cover
          activity={activity}
          className='aspect-video size-auto w-full rounded-xl'
        />
      )}
      {activity.steps.length > 1 || (activity.steps.length && !casting) ? (
        <LiveSteps session={session} />
      ) : null}
    </div>
  )
}

export default LiveSide
