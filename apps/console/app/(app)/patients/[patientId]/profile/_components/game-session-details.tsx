'use client'

import { useUserName } from '@virtality/react-query'
import type { SessionGame } from '@virtality/db'
import { useClientT } from '@/i18n/use-client-t'
import {
  formatGameSeconds,
  type GameSessionFigures,
} from '@/lib/game-session-display'
import DetailRow from './session-detail-row'

const NONE = '—'

/** Session Details for a Game Session: its time, runs and best figures. */
const GameSessionDetails = ({
  endReason,
  figures,
  durationMin,
}: {
  endReason: SessionGame['endReason'] | null
  figures: GameSessionFigures
  durationMin: number | null
}) => {
  const { t } = useClientT('patients')
  const { data: userName } = useUserName()

  return (
    <div>
      <h3 className='mb-2 font-medium'>{t('session.details')}</h3>
      <div className='space-y-2 text-sm'>
        <DetailRow label={t('session.duration')}>
          {durationMin == null
            ? NONE
            : t('session.durationMinutes', { minutes: durationMin.toFixed(1) })}
        </DetailRow>
        <DetailRow label={t('session.game.endedBy')}>
          {endReason ? t(`session.game.endReason.${endReason}`) : NONE}
        </DetailRow>
        <DetailRow label={t('session.game.runs')}>{figures.runCount}</DetailRow>
        <DetailRow label={t('session.game.bestScore')}>
          {figures.bestScore == null
            ? NONE
            : t('session.game.bestScoreRun', {
                score: figures.bestScore,
                run: figures.bestRunNumber,
              })}
        </DetailRow>
        <DetailRow label={t('session.game.bestLevel')}>
          {figures.bestLevel ?? NONE}
        </DetailRow>
        <DetailRow label={t('session.game.bestPlankTime')}>
          {figures.bestPlankSec == null
            ? NONE
            : formatGameSeconds(figures.bestPlankSec)}
        </DetailRow>
        <DetailRow label={t('session.game.totalPlankTime')}>
          {formatGameSeconds(figures.totalPlankSec)}
        </DetailRow>
        <DetailRow label={t('session.therapist')}>
          <span className='ph-sensitive'>
            {userName ?? t('session.unknownTherapist')}
          </span>
        </DetailRow>
      </div>
    </div>
  )
}

export default GameSessionDetails
