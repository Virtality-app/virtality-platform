'use client'

import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
import MosaicBoardPreview from '@/components/mosaic/mosaic-board-preview'
import MosaicDesktopGate from '@/components/mosaic/mosaic-desktop-gate'
import MosaicEditor from '@/components/mosaic/mosaic-editor'
import { useMosaicPhoneGate } from '@/hooks/use-mosaic-phone-gate'
import { useMosaic } from '@virtality/react-query'

const MosaicDashboard = () => {
  const isPhone = useMosaicPhoneGate()
  const boardQuery = useMosaic()
  const { data: board, isPending } = boardQuery
  const failure = toQueryFailure(boardQuery)

  if (isPhone) {
    return <MosaicDesktopGate />
  }

  if (failure) {
    return (
      <ErrorState
        title="Couldn't load the saved Mosaic."
        error={failure.error}
        onRetry={failure.retry}
        isRetrying={failure.isRetrying}
      />
    )
  }

  return (
    <div className='space-y-10'>
      <MosaicBoardPreview board={board} isLoading={isPending} />
      <MosaicEditor />
    </div>
  )
}

export default MosaicDashboard
