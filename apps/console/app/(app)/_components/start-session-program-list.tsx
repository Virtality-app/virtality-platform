'use client'

import { useClientT } from '@/i18n/use-client-t'
import type { HomeDashboardData } from './use-home-dashboard-data'
import StartSessionProgramRow from './start-session-program-row'
import type { StartSessionPicker } from './use-start-session-picker'

/** The Programs tab: the last used program leads, the rest keep library order. */
const StartSessionProgramList = ({
  programs,
  picker,
}: {
  programs: HomeDashboardData['programs']
  picker: StartSessionPicker
}) => {
  const { t } = useClientT('home')
  const { lastProgramId } = picker

  const lastUsed = programs.find((program) => program.id === lastProgramId)
  const rows = [
    ...(lastUsed ? [lastUsed] : []),
    ...programs.filter((program) => program.id !== lastProgramId),
  ]

  return (
    <>
      {programs.length === 0 ? (
        <p className='text-muted-foreground text-[13px]'>
          {t('startSession.noPrograms')}
        </p>
      ) : null}
      {rows.map((program) => (
        <StartSessionProgramRow
          key={program.id}
          program={program}
          picker={picker}
        />
      ))}
    </>
  )
}

export default StartSessionProgramList
