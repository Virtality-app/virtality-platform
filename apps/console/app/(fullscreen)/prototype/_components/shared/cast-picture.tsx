// PROTOTYPE: throwaway. Stands in for the headset's picture, which arrives a
// moment after it is asked for.
/* eslint-disable i18next/no-literal-string */
import { useEffect, useState } from 'react'
import { Loader2, RectangleGoggles } from 'lucide-react'
import KindIcon from './kind-icon'
import type { Session } from './types'

const CastPicture = ({
  session,
  online,
}: {
  session: Session
  online: boolean
}) => {
  const [live, setLive] = useState(false)
  useEffect(() => {
    if (!online) return
    const timer = setTimeout(() => setLive(true), 1500)
    return () => clearTimeout(timer)
  }, [online])
  const { activity, stepIndex } = session
  const picture = activity.thumbnailUrl ?? activity.steps[stepIndex]?.image

  if (!online || !live) {
    return (
      <p
        aria-live='polite'
        className='flex size-full flex-col items-center justify-center gap-3 p-6 text-center text-zinc-300'
      >
        {online ? (
          <Loader2 className='size-8 animate-spin' aria-hidden />
        ) : (
          <RectangleGoggles className='size-8' aria-hidden />
        )}
        {online
          ? 'Getting the picture from the headset'
          : 'The picture appears when the headset is on'}
      </p>
    )
  }
  return (
    <div
      role='img'
      aria-label='What the patient sees'
      style={picture ? { backgroundImage: `url("${picture}")` } : undefined}
      className='size-full bg-contain bg-center bg-no-repeat'
    >
      <span className='absolute top-3 left-3 rounded-md bg-black/75 px-2 py-1 text-sm text-white'>
        Pretend picture
      </span>
      {picture ? null : (
        <span className='grid size-full place-items-center text-zinc-300'>
          <KindIcon kind={activity.kind} className='size-16' />
        </span>
      )}
    </div>
  )
}

export default CastPicture
