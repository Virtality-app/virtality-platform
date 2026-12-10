'use client'

import type { summarizeGameRuns } from '@virtality/shared/utils'
import { useClientT } from '@/i18n/use-client-t'
import { formatSessionTimer } from '@/lib/immersive-video-status'

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex flex-col'>
      <dt className='text-muted-foreground text-xs'>{label}</dt>
      <dd className='text-lg font-semibold tabular-nums'>{value}</dd>
    </div>
  )
}

/** Best-of figures. They ignore cut-short runs, so they are blank until a run completes. */
export function GameSummaryFigures({
  summary,
}: {
  summary: ReturnType<typeof summarizeGameRuns>
}) {
  const { t } = useClientT('patient-dashboard')
  const dash = '—'

  return (
    <dl className='flex flex-wrap gap-x-8 gap-y-2'>
      <Figure
        label={t('game.bestScore')}
        value={summary.bestScore == null ? dash : String(summary.bestScore)}
      />
      <Figure
        label={t('game.bestLevel')}
        value={summary.bestLevel == null ? dash : String(summary.bestLevel)}
      />
      <Figure
        label={t('game.bestPlankTime')}
        value={
          summary.bestPlankSec == null
            ? dash
            : formatSessionTimer(summary.bestPlankSec)
        }
      />
      <Figure
        label={t('game.totalPlankTime')}
        value={formatSessionTimer(summary.totalPlankSec)}
      />
    </dl>
  )
}
