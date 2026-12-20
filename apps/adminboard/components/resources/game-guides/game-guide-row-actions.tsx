'use client'

import { Button } from '@/components/ui/button'
import { Film, Trash2 } from 'lucide-react'

/** Change or remove a guide's video, shown on its row. */
export function GameGuideRowActions({
  title,
  onChange,
  onRemove,
}: {
  title: string
  onChange: () => void
  onRemove: () => void
}) {
  return (
    <div className='flex justify-end gap-2'>
      <Button
        variant='outline'
        size='sm'
        onClick={onChange}
        aria-label={`Change the ${title} guide video`}
      >
        <Film />
        Change video
      </Button>
      <Button
        variant='ghost'
        size='sm'
        onClick={onRemove}
        aria-label={`Remove the ${title} guide video`}
      >
        <Trash2 />
        Remove
      </Button>
    </div>
  )
}
