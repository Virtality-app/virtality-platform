// PROTOTYPE: throwaway. The game needs the room, so this comes before it. The
// headset does the work; the page only says what to do and follows along.
/* eslint-disable i18next/no-literal-string */
import { Loader2, Play, RectangleGoggles, ScanLine } from 'lucide-react'
import { useGameGuide } from '@virtality/react-query'
import { Button } from '@virtality/ui/components/button'
import { ROOM_SCAN_GUIDE_KEY } from '@/lib/room-scan-tour'
import Cover from './cover'
import ScanSteps from './scan-steps'
import type { Session, SessionAction } from './types'

const LiveScan = ({
  session,
  online,
  onAct,
}: {
  session: Session
  online: boolean
  onAct: (action: SessionAction) => void
}) => {
  const guide = useGameGuide(ROOM_SCAN_GUIDE_KEY)
  const { phase, activity, headsetName, patient } = session
  const scanning = phase === 'scan'
  const videoUrl = guide.data?.cdnUrl

  return (
    <section
      aria-label='Room scan'
      className='grid w-full items-center gap-10 lg:grid-cols-2'
    >
      <div className='flex min-w-0 flex-col gap-8'>
        <h1 className='text-4xl font-semibold tracking-tight text-balance md:text-5xl'>
          {scanning
            ? 'Scan the room first'
            : phase === 'scanned'
              ? 'The room is scanned'
              : 'The scan wasn’t saved'}
        </h1>
        {scanning ? <ScanSteps /> : null}
        <p aria-live='polite' className='flex items-start gap-3 text-lg'>
          {scanning && online ? (
            <Loader2
              className='mt-1 size-5 shrink-0 animate-spin'
              aria-hidden
            />
          ) : scanning ? (
            <RectangleGoggles className='mt-1 size-5 shrink-0' aria-hidden />
          ) : null}
          <span>
            {phase === 'scanned' ? (
              <>
                Give the headset to{' '}
                <b className='ph-sensitive font-semibold'>{patient.name}</b>,
                then start {activity.title}.
              </>
            ) : phase === 'scan-lost' ? (
              'It was closed in the headset before the last step. Scan again and finish every step.'
            ) : online ? (
              `Scanning with ${headsetName}. This page moves on by itself.`
            ) : (
              `Turn on ${headsetName}. The scan opens in it by itself.`
            )}
          </span>
        </p>
        <div className='flex flex-wrap gap-3'>
          {scanning ? null : (
            <Button
              variant='primary'
              className='h-14 px-8 text-base'
              onClick={() => onAct(phase === 'scanned' ? 'play' : 'scan')}
            >
              {phase === 'scanned' ? (
                <Play className='size-5 fill-current' />
              ) : (
                <ScanLine className='size-5' />
              )}
              {phase === 'scanned' ? 'Start the game' : 'Scan again'}
            </Button>
          )}
          <Button
            variant='outline'
            className='h-14 px-6 text-base'
            onClick={() => onAct('cancel')}
          >
            Cancel
          </Button>
        </div>
      </div>
      {videoUrl && phase !== 'scanned' ? (
        <video
          src={videoUrl}
          aria-label='How to scan the room'
          controls
          autoPlay
          muted
          loop
          playsInline
          controlsList='nodownload'
          className='aspect-video w-full rounded-xl bg-black'
        />
      ) : (
        <Cover
          activity={activity}
          className='aspect-video size-auto w-full rounded-xl'
        />
      )}
    </section>
  )
}

export default LiveScan
