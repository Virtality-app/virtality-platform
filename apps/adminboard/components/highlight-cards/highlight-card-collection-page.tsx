import PageContainer from '@/components/layout/page-container'
import { HighlightCardCollectionEditor } from '@/components/highlight-cards/highlight-card-collection-editor'
import type { HighlightCardCollection } from '@virtality/shared/types'

type HighlightCardCollectionPageProps = {
  collection: HighlightCardCollection
}

export function HighlightCardCollectionPage({
  collection,
}: HighlightCardCollectionPageProps) {
  return (
    <PageContainer>
      <HighlightCardCollectionEditor collection={collection} />
    </PageContainer>
  )
}
