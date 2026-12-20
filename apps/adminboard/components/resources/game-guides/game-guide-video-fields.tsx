'use client'

import { GAME_GUIDE_UPLOAD_PREFIX } from '@/lib/game-guide'
import { GameGuideKeyField } from './game-guide-key-field'
import { GameGuideVideoSource } from './game-guide-video-source'

/** Pick or upload the MP4, then show which one is chosen. */
export function GameGuideVideoFields() {
  return (
    <div className='flex flex-col gap-3'>
      <p className='text-muted-foreground text-sm'>
        Pick an existing MP4 from the Bucket or upload a new one under{' '}
        <span className='font-mono'>{GAME_GUIDE_UPLOAD_PREFIX}/</span>.
      </p>
      <GameGuideVideoSource />
      <GameGuideKeyField />
    </div>
  )
}
