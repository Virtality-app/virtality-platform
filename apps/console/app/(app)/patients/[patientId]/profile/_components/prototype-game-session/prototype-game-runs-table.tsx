'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Every Game Run of the session, one row each.

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@virtality/ui/components/table'
import { Badge } from '@virtality/ui/components/badge'
import { cn } from '@/lib/utils'
import { formatSec, type PrototypeGameRun } from './prototype-game-session-data'

const COLUMNS = [
  'Run',
  'Score',
  'Level',
  'Best combo',
  'Cubes',
  'Bombs cleared',
  'Bombs hit',
  'Run length',
  'Plank Time',
]

const PrototypeGameRunsTable = ({
  runs,
  bestRunNumber,
}: {
  runs: PrototypeGameRun[]
  bestRunNumber: number | null
}) => (
  <Table>
    <TableHeader>
      <TableRow>
        {COLUMNS.map((column, i) => (
          <TableHead key={column} className={cn(i > 0 && 'text-right')}>
            {column}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
    <TableBody>
      {runs.map((run) => (
        <TableRow
          key={run.runNumber}
          className={cn(run.cutShort && 'text-muted-foreground')}
        >
          <TableCell className='flex items-center gap-2'>
            {run.runNumber}
            {run.runNumber === bestRunNumber ? (
              <Badge variant='secondary' className='font-normal'>
                Best
              </Badge>
            ) : null}
            {run.cutShort ? (
              <Badge variant='outline' className='font-normal'>
                Cut short
              </Badge>
            ) : null}
          </TableCell>
          {[
            run.score,
            run.level,
            `×${run.bestCombo}`,
            run.cubesPlaced,
            run.bombsDefused,
            run.bombsExploded,
            formatSec(run.runSec),
            formatSec(run.plankSec),
          ].map((value, i) => (
            <TableCell key={i} className='text-right tabular-nums'>
              {value}
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  </Table>
)

export default PrototypeGameRunsTable
