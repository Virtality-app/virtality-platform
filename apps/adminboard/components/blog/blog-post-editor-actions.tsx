'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { notify } from '@/lib/notify'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'

type BlogPostEditorActionsProps = {
  title: string
  slug: string
  status: 'draft' | 'published' | 'archived'
  hasUnpublishedChanges: boolean
  /** Each action rejects on failure. */
  onDiscard: () => Promise<void>
  onUnpublish: () => Promise<void>
  onPublish: () => Promise<void>
}

/** Discard, Unpublish and Publish for the post being edited. */
export function BlogPostEditorActions({
  title,
  slug,
  status,
  hasUnpublishedChanges,
  onDiscard,
  onUnpublish,
  onPublish,
}: BlogPostEditorActionsProps) {
  const [confirming, setConfirming] = useState<'discard' | 'unpublish' | null>(
    null,
  )
  const [isPublishing, setIsPublishing] = useState(false)
  const isPublished = status === 'published'
  const target = { name: title || 'Untitled', detail: `/${slug}` }

  const handlePublish = async () => {
    setIsPublishing(true)
    try {
      await onPublish()
      notify.success(`${target.name} published`)
    } catch (error) {
      notify.error('Could not publish.', error)
    } finally {
      setIsPublishing(false)
    }
  }

  return (
    <>
      {isPublished && hasUnpublishedChanges ? (
        <Button
          type='button'
          variant='outline'
          onClick={() => setConfirming('discard')}
        >
          Discard changes
        </Button>
      ) : null}
      {isPublished ? (
        <Button
          type='button'
          variant='outline'
          onClick={() => setConfirming('unpublish')}
        >
          Unpublish
        </Button>
      ) : null}
      <Button
        type='button'
        variant='primary'
        disabled={isPublishing || status === 'archived'}
        onClick={handlePublish}
      >
        {isPublishing ? <Loader2 className='size-4 animate-spin' /> : null}
        Publish
      </Button>

      <ConfirmDialog
        open={confirming === 'discard'}
        onOpenChange={(open) => setConfirming(open ? 'discard' : null)}
        title='Discard unpublished edits'
        description='Throws away every edit since the last publish and reloads the live version into the editor.'
        target={target}
        confirmLabel='Discard edits'
        irreversible
        failureMessage='Could not discard.'
        onConfirm={async () => {
          await onDiscard()
          notify.success('Discarded unpublished edits.')
        }}
      />
      <ConfirmDialog
        open={confirming === 'unpublish'}
        onOpenChange={(open) => setConfirming(open ? 'unpublish' : null)}
        title='Unpublish post'
        description='Takes the post off the website and back to draft. Its link stops working until you publish again.'
        target={target}
        confirmLabel='Unpublish'
        destructive
        failureMessage='Could not unpublish.'
        onConfirm={async () => {
          await onUnpublish()
          notify.success(`${target.name} unpublished`)
        }}
      />
    </>
  )
}
