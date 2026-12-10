'use client'

import { FormFileInput } from '@/components/ui/form'
import { GAME_THUMBNAIL_ACCEPT } from '@/lib/game-forms'
import type { GameFormValues } from '@/lib/game-forms'
import { cn } from '@/lib/utils'
import { useFormContext } from 'react-hook-form'

/** Current thumbnail, if any, and a picker for a new one. */
export function GameThumbnailField({
  thumbnailUrl,
}: {
  thumbnailUrl: string | null
}) {
  const { control } = useFormContext<GameFormValues>()

  return (
    <div className='space-y-3'>
      {thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl}
          alt='Game thumbnail'
          className={cn('h-24 w-24 rounded object-cover')}
        />
      ) : null}
      <FormFileInput
        control={control}
        name='thumbnail'
        label={thumbnailUrl ? 'Replace thumbnail' : 'Thumbnail'}
        description='JPEG, PNG or WebP, up to 5 MB. A game needs one to be published.'
        accept={GAME_THUMBNAIL_ACCEPT}
      />
    </div>
  )
}
