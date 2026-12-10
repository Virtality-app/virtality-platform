'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Variant B: a row of metric tiles first, then Plank
// Time per run as bars, then the full table.

import { Card } from '@virtality/ui/components/card'
import { Separator } from '@virtality/ui/components/separator'
import PrototypeGameSessionHeader from './prototype-game-session-header'
import PrototypeGameRunsTable from './prototype-game-runs-table'
import PrototypeGameRunBars from './prototype-game-run-bars'
import {
  formatSec,
  PROTOTYPE_GAME_SESSION as session,
  summarizeRuns,
} from './prototype-game-session-data'

const PrototypeGameSessionMetrics = () => {
  const summary = summarizeRuns(session.runs)
  const tiles = [
    { label: 'Runs', value: summary.runCount, unit: '' },
    {
      label: 'Best score',
      value: summary.bestScore,
      unit: `run ${summary.bestRunNumber}`,
    },
    { label: 'Highest level', value: summary.highestLevel, unit: '' },
    {
      label: 'Total Plank Time',
      value: formatSec(summary.totalPlankSec),
      unit: 'min',
    },
    {
      label: 'Longest plank',
      value: formatSec(summary.longestPlankSec),
      unit: 'min',
    },
    {
      label: 'Session',
      value: formatSec(session.durationSec),
      unit: session.endReason,
    },
  ]

  return (
    <Card className='flex-1 p-6'>
      <PrototypeGameSessionHeader />
      <div className='grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6'>
        {tiles.map((tile) => (
          <div key={tile.label} className='rounded-lg border p-3'>
            <div className='text-muted-foreground text-xs font-medium'>
              {tile.label}
            </div>
            <div className='mt-1 text-3xl font-semibold tabular-nums'>
              {tile.value}
            </div>
            <div className='text-muted-foreground text-xs'>{tile.unit}</div>
          </div>
        ))}
      </div>
      <Separator />
      <div>
        <h3 className='mb-3 font-medium'>Plank Time per run</h3>
        <PrototypeGameRunBars runs={session.runs} />
      </div>
      <details>
        <summary className='cursor-pointer text-sm font-medium'>
          All run results
        </summary>
        <div className='mt-3'>
          <PrototypeGameRunsTable
            runs={session.runs}
            bestRunNumber={summary.bestRunNumber}
          />
        </div>
      </details>
    </Card>
  )
}

export default PrototypeGameSessionMetrics
