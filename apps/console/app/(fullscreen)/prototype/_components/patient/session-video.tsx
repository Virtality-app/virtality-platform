// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { getImmersiveWatched } from '@/lib/immersive-session-display'
import type { SessionListRowModel } from '@/lib/session-list-row'
import Figure from './figure'

const SessionVideo = ({ row }: { row: SessionListRowModel }) => {
  const video = row.session.sessionImmersiveVideo
  if (!video) return null
  const { watched, total, percent } = getImmersiveWatched(video)

  return (
    <dl className='grid grid-cols-2 gap-x-6 gap-y-5'>
      <Figure
        label='Watched'
        value={watched ?? '—'}
        hint={
          watched == null
            ? 'The headset didn’t report it'
            : total
              ? `of ${total}, ${percent}%`
              : undefined
        }
      />
      <Figure
        label='Activity'
        value={video.activity === 'CYCLING' ? 'Cycling' : 'Walking'}
      />
    </dl>
  )
}

export default SessionVideo
