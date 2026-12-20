'use client'

import { useClientT } from '@/i18n/use-client-t'
import type { HomeDashboardData } from './use-home-dashboard-data'
import StartSessionStep from './start-session-step'
import StartSessionWhatTabs from './start-session-what-tabs'
import StartSessionProgramList from './start-session-program-list'
import StartSessionProgramFooter from './start-session-program-footer'
import StartSessionGameList from './start-session-game-list'
import type { StartSessionPicker } from './use-start-session-picker'
import { resolveGamesEnabled } from '@/lib/games-feature'

/** Step 2: what to run, a program or a game, behind a Programs | Games switch. */
const StartSessionWhatStep = ({
  programs,
  picker,
}: {
  programs: HomeDashboardData['programs']
  picker: StartSessionPicker
}) => {
  const { t } = useClientT('home')
  const { selection, tab, setTab } = picker

  return (
    <StartSessionStep
      number={2}
      label={t('startSession.what')}
      tourTarget='session-program'
      done={Boolean(selection.programId || selection.gameId)}
      toolbar={
        resolveGamesEnabled() ? (
          <StartSessionWhatTabs tab={tab} onChange={setTab} />
        ) : undefined
      }
      footer={
        tab === 'program' ? (
          <StartSessionProgramFooter picker={picker} />
        ) : undefined
      }
    >
      {tab === 'game' ? (
        <StartSessionGameList picker={picker} />
      ) : (
        <StartSessionProgramList programs={programs} picker={picker} />
      )}
    </StartSessionStep>
  )
}

export default StartSessionWhatStep
