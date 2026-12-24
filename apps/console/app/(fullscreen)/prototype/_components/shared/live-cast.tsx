// PROTOTYPE: throwaway. What the patient sees, next to the controls.
/* eslint-disable i18next/no-literal-string */
import { useRef, useState } from 'react'
import { Maximize, RotateCcw } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import CastPicture from './cast-picture'
import type { Session } from './types'

const LiveCast = ({
  session,
  online,
}: {
  session: Session
  online: boolean
}) => {
  const frame = useRef<HTMLDivElement>(null)
  const [attempt, setAttempt] = useState(0)

  return (
    <figure className='flex min-w-0 flex-col gap-2'>
      <div
        ref={frame}
        className='relative aspect-video w-full overflow-hidden rounded-xl bg-black'
      >
        <CastPicture
          key={`${online}-${attempt}`}
          session={session}
          online={online}
        />
      </div>
      <figcaption className='flex flex-wrap items-center gap-1'>
        <span className='text-muted-foreground mr-auto'>
          What <span className='ph-sensitive'>{session.patient.name}</span> sees
        </span>
        <Button
          variant='ghost'
          className='h-11 text-base'
          disabled={!online}
          onClick={() => setAttempt((n) => n + 1)}
        >
          <RotateCcw /> Retry
        </Button>
        <Button
          variant='ghost'
          className='h-11 text-base'
          onClick={() => void frame.current?.requestFullscreen()}
        >
          <Maximize /> Full screen
        </Button>
      </figcaption>
    </figure>
  )
}

export default LiveCast
