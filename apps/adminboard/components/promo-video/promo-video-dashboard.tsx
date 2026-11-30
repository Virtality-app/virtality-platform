'use client'

import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
import PageHeader from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AssignPromoVideoDialog } from '@/components/promo-video/assign-promo-video-dialog'
import { ClearPromoVideoDialog } from '@/components/promo-video/clear-promo-video-dialog'
import { usePromoVideo } from '@virtality/react-query'
import { Film, Trash2 } from 'lucide-react'
import { useState } from 'react'

const PromoVideoDashboard = () => {
  const [assignOpen, setAssignOpen] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)
  const promoVideoQuery = usePromoVideo()
  const { data: promoVideo = null, isPending } = promoVideoQuery
  const failure = toQueryFailure(promoVideoQuery)

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        title='Promo video'
        description='The video in the website landing promo section. Changes go live immediately. Clearing hides the section without deleting the file.'
        actions={
          <>
            {promoVideo ? (
              <Button
                variant='outline'
                className='flex items-center'
                onClick={() => setClearOpen(true)}
              >
                <Trash2 />
                Clear
              </Button>
            ) : null}
            <Button
              variant='primary'
              className='flex items-center'
              onClick={() => setAssignOpen(true)}
            >
              <Film />
              {promoVideo ? 'Replace video' : 'Assign video'}
            </Button>
          </>
        }
      />

      {isPending ? (
        <Skeleton className='aspect-video w-full max-w-4xl rounded-xl' />
      ) : failure ? (
        <ErrorState
          title="Couldn't load the promo video."
          error={failure.error}
          onRetry={failure.retry}
          isRetrying={failure.isRetrying}
        />
      ) : promoVideo ? (
        <div className='space-y-3'>
          <p
            className='text-muted-foreground truncate font-mono text-xs'
            title={promoVideo.objectKey}
          >
            {promoVideo.objectKey}
          </p>
          <div className='overflow-hidden rounded-xl border bg-black'>
            <video
              key={promoVideo.cdnUrl}
              controls
              controlsList='nodownload'
              src={promoVideo.cdnUrl}
              className='aspect-video w-full'
            />
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Film}
          title='No promo video assigned.'
          description='The landing promo section is hidden until you assign one.'
        />
      )}

      <AssignPromoVideoDialog open={assignOpen} onOpenChange={setAssignOpen} />
      <ClearPromoVideoDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        promoVideo={promoVideo}
      />
    </div>
  )
}

export default PromoVideoDashboard
