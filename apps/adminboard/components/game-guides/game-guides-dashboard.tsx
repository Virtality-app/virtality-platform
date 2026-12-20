'use client'

import ErrorState from '@/components/shared/error-state'
import PageHeader from '@/components/layout/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { toQueryFailure } from '@/lib/query-failure'
import { useGameGuides } from '@virtality/react-query'
import { GameGuideSlotCard } from './game-guide-slot-card'

/** Every Game Guide slot the console has, each with its video. */
const GameGuidesDashboard = () => {
  const guidesQuery = useGameGuides()
  const failure = toQueryFailure(guidesQuery)

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        title='Game guides'
        description='Videos the console plays to walk physios through a step, such as scanning the room. The console decides where each guide shows; here you choose its video. Changes reach the console on its next page load.'
      />

      {guidesQuery.isPending ? (
        <Skeleton className='h-72 w-full max-w-4xl rounded-xl' />
      ) : failure ? (
        <ErrorState
          title="Couldn't load the game guides."
          error={failure.error}
          onRetry={failure.retry}
          isRetrying={failure.isRetrying}
        />
      ) : (
        <div className='flex max-w-4xl flex-col gap-4'>
          {guidesQuery.data?.map((guide) => (
            <GameGuideSlotCard key={guide.slot} guide={guide} />
          ))}
        </div>
      )}
    </div>
  )
}

export default GameGuidesDashboard
