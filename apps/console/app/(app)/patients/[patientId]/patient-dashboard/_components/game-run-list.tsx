'use client'

import type { GameRunEndPayload } from '@virtality/shared/types'
import { bestGameRunIndex } from '@virtality/shared/utils'
import { Badge } from '@virtality/ui/components/badge'
import { useClientT } from '@/i18n/use-client-t'
import { cn } from '@/lib/utils'
import { formatSessionTimer } from '@/lib/immersive-video-status'

/** Finished **Game Runs** of the loaded game. Plank Time is in the plank, not the run's length. */
export function GameRunList({
  runs,
  className,
}: {
  runs: GameRunEndPayload[]
  className?: string
}) {
  const { t } = useClientT('patient-dashboard')
  const bestIndex = bestGameRunIndex(runs)

  return (
    <table className={cn('w-full text-sm', className)}>
      <thead className='text-muted-foreground text-left text-xs'>
        <tr>
          <th className='py-1 font-medium'>{t('game.run')}</th>
          <th className='py-1 text-right font-medium'>{t('game.score')}</th>
          <th className='py-1 text-right font-medium'>{t('game.level')}</th>
          <th className='py-1 text-right font-medium'>{t('game.plankTime')}</th>
        </tr>
      </thead>
      <tbody className='tabular-nums'>
        {runs.map((run, index) => (
          <tr key={run.runNumber} className='border-t'>
            <td className='py-1.5'>
              <span className='flex flex-wrap items-center gap-2'>
                {run.runNumber}
                {run.cutShort ? (
                  <Badge variant='outline'>{t('game.cutShort')}</Badge>
                ) : null}
                {index === bestIndex ? (
                  <Badge variant='secondary'>{t('game.best')}</Badge>
                ) : null}
              </span>
            </td>
            <td className='py-1.5 text-right'>{run.score}</td>
            <td className='py-1.5 text-right'>{run.level}</td>
            <td className='py-1.5 text-right'>
              {formatSessionTimer(run.plankSec)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
