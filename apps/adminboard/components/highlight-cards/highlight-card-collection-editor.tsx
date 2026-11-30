'use client'

import ContentSkeleton from '@/components/shared/content-skeleton'
import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
import PageHeader from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { HighlightCardFormDialog } from '@/components/highlight-cards/highlight-card-form-dialog'
import type { HighlightCardDialogMode } from '@/components/highlight-cards/highlight-card-form-dialog'
import { HighlightCardList } from '@/components/highlight-cards/highlight-card-list'
import {
  canAddHighlightCard,
  HIGHLIGHT_CARD_COLLECTION_DESCRIPTIONS,
  HIGHLIGHT_CARD_COLLECTION_LABELS,
} from '@/lib/highlight-cards'
import type {
  HighlightCardCollection,
  HighlightCardListItem,
} from '@virtality/shared/types'
import { useHighlightCards } from '@virtality/react-query'
import { PlusSquare } from 'lucide-react'
import { useState, type ReactNode } from 'react'

type HighlightCardCollectionEditorProps = {
  collection: HighlightCardCollection
}

export function HighlightCardCollectionEditor({
  collection,
}: HighlightCardCollectionEditorProps) {
  const [dialogMode, setDialogMode] = useState<HighlightCardDialogMode>(null)
  const [editingCard, setEditingCard] = useState<HighlightCardListItem | null>(
    null,
  )
  const cardsQuery = useHighlightCards(collection)
  const { data: cards = [], isPending } = cardsQuery
  const failure = toQueryFailure(cardsQuery)
  const canAdd = canAddHighlightCard(cards.length)

  const handleEdit = (card: HighlightCardListItem) => {
    setEditingCard(card)
    setDialogMode('edit')
  }

  const handleCloseDialog = () => {
    setDialogMode(null)
    setEditingCard(null)
  }

  const handleOpenCreate = () => {
    setEditingCard(null)
    setDialogMode('create')
  }

  let cardListContent: ReactNode
  if (isPending) {
    cardListContent = <ContentSkeleton variant='list' count={4} />
  } else if (failure) {
    cardListContent = (
      <ErrorState
        title="Couldn't load Highlight Cards."
        error={failure.error}
        onRetry={failure.retry}
        isRetrying={failure.isRetrying}
      />
    )
  } else if (cards.length === 0) {
    cardListContent = (
      <EmptyState
        title='No cards yet.'
        description='The website hides this grid while the collection is empty.'
      />
    )
  } else {
    cardListContent = (
      <HighlightCardList
        collection={collection}
        cards={cards}
        onEdit={handleEdit}
      />
    )
  }

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        title={HIGHLIGHT_CARD_COLLECTION_LABELS[collection]}
        description={HIGHLIGHT_CARD_COLLECTION_DESCRIPTIONS[collection]}
        actions={
          <Button
            variant='primary'
            className='flex items-center'
            disabled={!canAdd}
            onClick={handleOpenCreate}
          >
            <PlusSquare />
            Add card
          </Button>
        }
      />

      {cardListContent}

      <HighlightCardFormDialog
        collection={collection}
        card={editingCard}
        mode={dialogMode}
        onClose={handleCloseDialog}
      />
    </div>
  )
}
