// PROTOTYPE: throwaway. Every run on one line, plank time included.
/* eslint-disable i18next/no-literal-string */
import type { GameRun } from '@virtality/db'
import { cn } from '@/lib/utils'
import { getGameRunRows } from '@/lib/game-session-display'

const HEAD = ['Run', 'Score', 'Level', 'Combo', 'Cubes', 'Length', 'Plank']
const CELL = 'py-2 pl-3 text-right align-top first:pl-0 first:text-left'

const GameRuns = ({ runs }: { runs: GameRun[] }) => {
  const rows = getGameRunRows(runs)
  if (!rows.length) return <p>The headset recorded no runs.</p>

  return (
    <div className='overflow-x-auto'>
      <table className='w-full tabular-nums'>
        <thead className='text-muted-foreground border-b text-sm'>
          <tr>
            {HEAD.map((name) => (
              <th key={name} scope='col' className={cn(CELL, 'font-normal')}>
                {name}
              </th>
            ))}
            <th scope='col' className={cn(CELL, 'font-normal')}>
              Bombs
            </th>
          </tr>
        </thead>
        <tbody className='divide-y border-b'>
          {rows.map((run) => (
            <tr key={run.runNumber} className={cn(run.isBest && 'font-medium')}>
              <th scope='row' className={cn(CELL, 'font-[inherit]')}>
                {run.runNumber}
                {run.isBest ? ', best' : run.cutShort ? ', cut short' : ''}
              </th>
              <td className={CELL}>{run.score}</td>
              <td className={CELL}>{run.level}</td>
              <td className={CELL}>×{run.bestCombo}</td>
              <td className={CELL}>{run.cubesPlaced}</td>
              <td className={CELL}>{run.runTime}</td>
              <td className={CELL}>{run.plankTime}</td>
              <td className={CELL}>
                {run.bombsDefused} defused
                <span className='text-muted-foreground block text-sm font-normal'>
                  {run.bombsExploded} exploded
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default GameRuns
