// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { Play, X } from 'lucide-react'
import ReactPlayer from 'react-player'
import type { Guide } from '@/data/static/guides'

const GuideRow = ({
  guide,
  open,
  onToggle,
}: {
  guide: Guide
  open: boolean
  onToggle: () => void
}) => {
  const Icon = open ? X : Play
  return (
    <div>
      <button
        type='button'
        aria-expanded={open}
        onClick={onToggle}
        className='hover:bg-muted/60 focus-visible:ring-ring/50 flex min-h-16 w-full cursor-pointer items-center gap-4 px-2 py-3 text-left text-lg font-medium outline-none focus-visible:ring-[3px]'
      >
        <span className='grid size-10 shrink-0 place-items-center rounded-full border'>
          <Icon className='size-4' aria-hidden />
        </span>
        {guide.title}
      </button>
      {open ? (
        <div className='px-2 pb-6'>
          <div className='bg-muted aspect-video w-full overflow-hidden rounded-lg'>
            <ReactPlayer
              src={guide.videoURL}
              playing
              controls
              width='100%'
              height='100%'
            />
          </div>
          {guide.metaData?.additionalInfoURL ? (
            <a
              href={guide.metaData.additionalInfoURL}
              target='_blank'
              rel='noreferrer'
              className='focus-visible:ring-ring/50 mt-3 inline-flex h-11 items-center rounded-md underline underline-offset-4 outline-none focus-visible:ring-[3px]'
            >
              Read more at Meta
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export default GuideRow
