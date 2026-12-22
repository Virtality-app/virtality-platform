'use client'

import Image from 'next/image'
import { type MouseEvent, useEffect, useRef } from 'react'
import { Pause, Play } from 'lucide-react'
import type { Exercise } from '@virtality/db'
import { shouldBypassVercelImageOptimization } from '@virtality/shared/utils'
import { Button } from '@virtality/ui/components/button'
import { useClientT } from '@/i18n/use-client-t'

interface ExerciseVideoThumbnailProps {
  exercise: Pick<Exercise, 'displayName' | 'image' | 'video'>
  /** Held by the list, so starting one video stops the one before it. */
  isPlaying: boolean
  onPlayingChange: (playing: boolean) => void
}

/** The exercise's image, with a button that plays its video in place. */
const ExerciseVideoThumbnail = ({
  exercise,
  isPlaying,
  onPlayingChange,
}: ExerciseVideoThumbnailProps) => {
  const { t } = useClientT('shared')
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    if (!isPlaying) return

    // Stopping a video that is still loading rejects its play(). Without this
    // flag that late rejection would also stop the video started after it.
    let isCurrent = true
    void videoRef.current?.play().catch(() => {
      if (isCurrent) onPlayingChange(false)
    })
    return () => {
      isCurrent = false
    }
  }, [isPlaying, exercise.video, onPlayingChange])

  const handleToggle = (e: MouseEvent) => {
    e.stopPropagation()
    onPlayingChange(!isPlaying)
  }

  return (
    <div className='bg-muted relative size-24 shrink-0 overflow-hidden rounded-md'>
      {isPlaying && exercise.video ? (
        <video
          ref={videoRef}
          muted
          loop
          autoPlay
          playsInline
          src={exercise.video}
          poster={exercise.image || '/placeholder.svg'}
          className='pointer-events-none size-full object-contain'
        />
      ) : (
        <Image
          src={exercise.image ?? '/placeholder.svg'}
          alt={t('exerciseLibrary.imageAlt', { name: exercise.displayName })}
          fill
          unoptimized={shouldBypassVercelImageOptimization(exercise.image)}
          className='object-contain'
          sizes='96px'
        />
      )}

      {exercise.video ? (
        <Button
          type='button'
          onClick={handleToggle}
          aria-label={
            isPlaying
              ? t('exerciseLibrary.pausePreview')
              : t('exerciseLibrary.playPreview')
          }
          className='absolute top-1/2 left-1/2 z-10 size-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/65 p-0 text-white shadow-md transition hover:scale-105 hover:bg-black/80 focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none'
        >
          {isPlaying ? (
            <Pause className='size-3.5 fill-current' />
          ) : (
            <Play className='size-3.5 fill-current' />
          )}
        </Button>
      ) : null}
    </div>
  )
}

export default ExerciseVideoThumbnail
