'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Variant A: the Immersive Session card's shape
// (details left, thumbnail right), with the runs table underneath.

import { Card } from '@virtality/ui/components/card'
import { Separator } from '@virtality/ui/components/separator'
import DetailRow from '../session-detail-row'
import PrototypeGameSessionHeader from './prototype-game-session-header'
import PrototypeGameRunsTable from './prototype-game-runs-table'
import {
  formatSec,
  PROTOTYPE_GAME_SESSION as session,
  summarizeRuns,
} from './prototype-game-session-data'

const PrototypeGameSessionClassic = () => {
  const summary = summarizeRuns(session.runs)

  return (
    <Card className='flex-1 p-6'>
      <PrototypeGameSessionHeader />
      <Separator />
      <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
        <div>
          <h3 className='mb-2 font-medium'>Session details</h3>
          <div className='space-y-2 text-sm'>
            <DetailRow label='Duration'>
              {formatSec(session.durationSec)}
            </DetailRow>
            <DetailRow label='Runs'>{summary.runCount}</DetailRow>
            <DetailRow label='Best score'>
              {summary.bestScore} (run {summary.bestRunNumber})
            </DetailRow>
            <DetailRow label='Highest level'>{summary.highestLevel}</DetailRow>
            <DetailRow label='Total Plank Time'>
              {formatSec(summary.totalPlankSec)}
            </DetailRow>
            <DetailRow label='Ended'>{session.endReason}</DetailRow>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={session.thumbnailUrl}
          alt=''
          className='aspect-video w-full max-w-sm rounded-lg border object-cover md:justify-self-end'
        />
      </div>
      <div>
        <h3 className='mb-2 font-medium'>Runs</h3>
        <PrototypeGameRunsTable
          runs={session.runs}
          bestRunNumber={summary.bestRunNumber}
        />
      </div>
    </Card>
  )
}

export default PrototypeGameSessionClassic
