'use client'

import { format } from 'date-fns'
import { useUserName } from '@virtality/react-query'
import type { SessionGame } from '@virtality/db'
import { useClientT } from '@/i18n/use-client-t'
import { useDateFnsLocale } from '@/hooks/use-date-fns-locale'
import {
  formatGameSeconds,
  type GameSessionFigures,
} from '@/lib/game-session-display'
import DetailRow from './session-detail-row'

const NONE = '—'

/** Session Details for a Game Session: its time, runs and best figures. */
const GameSessionDetails = ({
  game,
  figures,
  durationMin,
}: {
  game: Pick<SessionGame, 'startedAt' | 'endedAt' | 'endReason'>
  figures: GameSessionFigures
  durationMin: number | null
}) => {
  const { t } = useClientT('patients')
  const locale = useDateFnsLocale()
  const { data: userName } = useUserName()
  const when = (value: Date | string) =>
    t('session.dateAtTime', {
      date: format(new Date(value), 'PP', { locale }),
      time: format(new Date(value), 'H:mm'),
    })

  return (
    <div>
      <h3 className='mb-2 font-medium'>{t('session.details')}</h3>
      <div className='space-y-2 text-sm'>
        <DetailRow label={t('session.game.started')}>
          {when(game.startedAt)}
        </DetailRow>
        <DetailRow label={t('session.game.ended')}>
          {game.endedAt ? when(game.endedAt) : NONE}
        </DetailRow>
        <DetailRow label={t('session.duration')}>
          {durationMin == null
            ? NONE
            : t('session.durationMinutes', { minutes: durationMin.toFixed(1) })}
        </DetailRow>
        <DetailRow label={t('session.game.endedBy')}>
          {game.endReason
            ? t(`session.game.endReason.${game.endReason}`)
            : NONE}
        </DetailRow>
        <DetailRow label={t('session.game.runs')}>{figures.runCount}</DetailRow>
        <DetailRow label={t('session.game.totalPlankTime')}>
          {formatGameSeconds(figures.totalPlankSec)}
        </DetailRow>
        <DetailRow label={t('session.game.bestScore')}>
          {figures.bestScore ?? NONE}
        </DetailRow>
        <DetailRow label={t('session.game.bestPlankTime')}>
          {figures.bestPlankSec == null
            ? NONE
            : formatGameSeconds(figures.bestPlankSec)}
        </DetailRow>
        <DetailRow label={t('session.game.bestLevel')}>
          {figures.bestLevel ?? NONE}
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
