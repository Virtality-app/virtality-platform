'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { exerciseWizardDraftPath } from '@/lib/exercise-wizard-constants'
import { notify } from '@/lib/notify'
import { useDiscardExerciseDraft } from '@virtality/react-query'
import { formatDistanceToNow } from 'date-fns'
import Link from 'next/link'
import { useState } from 'react'

type ExerciseDraftRowProps = {
  draft: { id: string; displayName: string; updatedAt: string | Date }
}

/** One shared exercise draft, with Resume and a confirmed Discard. */
export function ExerciseDraftRow({ draft }: ExerciseDraftRowProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const { mutateAsync: discardDraft } = useDiscardExerciseDraft()
  const title = draft.displayName.trim() || 'Untitled draft'

  return (
    <li className='flex flex-wrap items-center justify-between gap-3 px-4 py-3'>
      <div className='min-w-0'>
        <p className='font-medium'>{title}</p>
        <p className='text-muted-foreground text-xs'>
          Updated{' '}
          {formatDistanceToNow(new Date(draft.updatedAt), { addSuffix: true })}
        </p>
      </div>
      <div className='flex gap-2'>
        <Button asChild variant='outline' size='sm'>
          <Link href={exerciseWizardDraftPath(draft.id)}>Resume</Link>
        </Button>
        <Button
          type='button'
          variant='ghost'
          size='sm'
          onClick={() => setConfirmOpen(true)}
        >
          Discard
        </Button>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title='Discard exercise draft'
        description='Deletes this shared draft for every admin. Nothing already in the exercise library changes.'
        target={{ name: title }}
        confirmLabel='Discard draft'
        irreversible
        failureMessage='Could not discard draft.'
        onConfirm={async () => {
          await discardDraft({ id: draft.id })
          notify.success(`Draft ${title} discarded`)
        }}
      />
    </li>
  )
}
