'use client'

import ContentSkeleton from '@/components/shared/content-skeleton'
import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
import { Button } from '@/components/ui/button'
import { useEmailAudiences } from '@virtality/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { EmailAudienceEditor } from './email-audience-editor'
import { EmailAudienceTable } from './email-audience-table'

type Selection = { kind: 'new' } | { kind: 'audience'; id: string } | null

/** Table of audiences; a row (or New audience) opens the editor full-width. */
export const EmailAudiencesPanel = () => {
  const [selection, setSelection] = useState<Selection>(null)
  const audiencesQuery = useEmailAudiences()
  const { data: audiences, isLoading } = audiencesQuery
  const failure = toQueryFailure(audiencesQuery)

  if (isLoading) {
    return <ContentSkeleton variant='list' count={4} />
  }

  if (failure) {
    return (
      <ErrorState
        title="Couldn't load Audiences."
        error={failure.error}
        onRetry={failure.retry}
        isRetrying={failure.isRetrying}
      />
    )
  }

  if (selection === null) {
    return (
      <EmailAudienceTable
        audiences={audiences ?? []}
        onSelect={(id) => setSelection({ kind: 'audience', id })}
        onCompose={() => setSelection({ kind: 'new' })}
      />
    )
  }

  const selected =
    selection.kind === 'audience'
      ? (audiences ?? []).find((audience) => audience.id === selection.id)
      : undefined

  return (
    <div className='space-y-4'>
      <Button
        type='button'
        variant='ghost'
        size='sm'
        onClick={() => setSelection(null)}
      >
        <ArrowLeft className='mr-1.5 size-4' />
        Audiences
      </Button>
      {selection.kind === 'new' || selected ? (
        <EmailAudienceEditor
          key={selected?.id ?? 'new'}
          audience={selected ?? null}
          onSaved={(id) => setSelection({ kind: 'audience', id })}
          onDeleted={() => setSelection(null)}
        />
      ) : (
        <EmptyState
          title='Audience not found.'
          description='It may have been deleted. Go back to the list to pick another.'
        />
      )}
    </div>
  )
}
