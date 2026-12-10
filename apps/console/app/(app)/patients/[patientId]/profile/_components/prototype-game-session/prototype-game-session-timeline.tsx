'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Variant C: runs as cards in play order, with the
// session summary in a narrow side column. No table.

import { Card } from '@virtality/ui/components/card'
import DetailRow from '../session-detail-row'
import PrototypeGameSessionHeader from './prototype-game-session-header'
import PrototypeGameRunCard from './prototype-game-run-card'
import {
  formatSec,
  PROTOTYPE_GAME_SESSION as session,
  summarizeRuns,
} from './prototype-game-session-data'

const PrototypeGameSessionTimeline = () => {
  const summary = summarizeRuns(session.runs)

  return (
    <Card className='flex-1 p-6'>
      <PrototypeGameSessionHeader />
      <div className='grid gap-6 lg:grid-cols-[1fr_18rem]'>
        <div className='grid gap-3 md:grid-cols-2'>
          {session.runs.map((run) => (
            <PrototypeGameRunCard
              key={run.runNumber}
              run={run}
              best={run.runNumber === summary.bestRunNumber}
            />
          ))}
        </div>
        <aside className='flex flex-col gap-4'>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={session.thumbnailUrl}
            alt=''
            className='aspect-video w-full rounded-lg border object-cover'
          />
          <div className='space-y-2 text-sm'>
            <DetailRow label='Duration'>
              {formatSec(session.durationSec)}
            </DetailRow>
            <DetailRow label='Runs'>{summary.runCount}</DetailRow>
            <DetailRow label='Best score'>{summary.bestScore}</DetailRow>
            <DetailRow label='Highest level'>{summary.highestLevel}</DetailRow>
            <DetailRow label='Total Plank Time'>
              {formatSec(summary.totalPlankSec)}
            </DetailRow>
            <DetailRow label='Ended'>{session.endReason}</DetailRow>
          </div>
        </aside>
      </div>
    </Card>
  )
}

export default PrototypeGameSessionTimeline
