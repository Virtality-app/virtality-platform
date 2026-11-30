'use client'

import { ExerciseDraftRow } from './exercise-draft-row'
import { useExerciseDrafts } from '@virtality/react-query'
import { Spinner } from '@virtality/ui/components/spinner'

export function ExerciseDraftList() {
  const { data: drafts = [], isPending } = useExerciseDrafts()

  if (isPending) {
    return (
      <div className='flex justify-center py-6'>
        <Spinner className='size-6' />
      </div>
    )
  }

  if (drafts.length === 0) {
    return null
  }

  return (
    <section className='mb-8 rounded-lg border'>
      <div className='border-b px-4 py-3'>
        <h2 className='font-medium'>Exercise drafts</h2>
        <p className='text-muted-foreground text-sm'>
          Shared sittings any admin can resume or discard.
        </p>
      </div>
      <ul className='divide-y'>
        {drafts.map((draft) => (
          <ExerciseDraftRow key={draft.id} draft={draft} />
        ))}
      </ul>
    </section>
  )
}
