'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. The real program rows, routed through the prototype's
// activity state so picking a program switches the activity to "program".

import type { HomeDashboardData } from '../use-home-dashboard-data'
import type { StartSessionPicker } from '../use-start-session-picker'
import StartSessionProgramRow from '../start-session-program-row'
import type { PrototypeGamePick } from './use-prototype-game-pick'

const PrototypeProgramRows = ({
  programs,
  picker,
  pick,
}: {
  programs: HomeDashboardData['programs']
  picker: StartSessionPicker
  pick: PrototypeGamePick
}) => {
  const routed: StartSessionPicker = {
    ...picker,
    // Only show a program as picked while the activity is "program".
    selection: {
      ...picker.selection,
      programId:
        pick.activity === 'program' ? picker.selection.programId : null,
    },
    selectProgram: pick.selectProgram,
  }
  const lastUsed = programs.find((p) => p.id === picker.lastProgramId)
  const rows = [
    ...(lastUsed ? [lastUsed] : []),
    ...programs.filter((p) => p.id !== picker.lastProgramId),
  ]

  if (rows.length === 0)
    return <p className='text-muted-foreground text-[13px]'>No programs yet</p>

  return (
    <>
      {rows.map((program) => (
        <StartSessionProgramRow
          key={program.id}
          program={program}
          picker={routed}
        />
      ))}
    </>
  )
}

export default PrototypeProgramRows
