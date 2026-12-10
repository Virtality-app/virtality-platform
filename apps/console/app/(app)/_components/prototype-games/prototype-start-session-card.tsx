'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. "Start a session" with games in the picker, three
// layouts switchable by `?variant=A|B|C`. Real patients, programs and headsets;
// the game catalog and the patient's Last Activity are fake.

import { Skeleton } from '@virtality/ui/components/skeleton'
import { cn } from '@/lib/utils'
import PrototypeSwitcher from '@/components/prototype/prototype-switcher'
import type { HomeDashboardData } from '../use-home-dashboard-data'
import { useStartSessionPicker } from '../use-start-session-picker'
import StartSessionPatientStep from '../start-session-patient-step'
import StartSessionHeadsetStep from '../start-session-headset-step'
import { PROTOTYPE_VARIANTS } from './prototype-games-data'
import { usePrototypeGamePick } from './use-prototype-game-pick'
import PrototypeWhatStepTabs from './prototype-what-step-tabs'
import PrototypeKindStep from './prototype-kind-step'
import PrototypeChooseStep from './prototype-choose-step'
import PrototypeWhatStepMixed from './prototype-what-step-mixed'
import PrototypeLaunchBar from './prototype-launch-bar'

const PrototypeStartSessionCard = ({
  data,
  variant,
}: {
  data: HomeDashboardData
  variant: string
}) => {
  const picker = useStartSessionPicker(data)
  const pick = usePrototypeGamePick(picker, data)
  const fourSteps = variant === 'B'

  return (
    <section className='bg-card text-card-foreground flex flex-col gap-5 rounded-xl border p-6 shadow-sm'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h2 className='text-base font-semibold'>Start a session</h2>
          <p className='text-muted-foreground text-sm'>
            Pick a patient, what to run, and a headset.
          </p>
        </div>
        <label className='text-muted-foreground flex items-center gap-2 rounded-md border border-dashed border-fuchsia-400 px-2 py-1 text-xs'>
          Prototype: patient&apos;s last activity
          <select
            value={pick.lastActivity}
            onChange={(e) => {
              const value = e.target.value as 'program' | 'game'
              pick.setLastActivity(value)
              pick.setActivity(value)
            }}
            className='bg-transparent'
          >
            <option value='game'>Game</option>
            <option value='program'>Program</option>
          </select>
        </label>
      </div>

      {data.isLoading ? (
        <Skeleton className='h-62' />
      ) : (
        <div
          className={cn(
            'grid gap-4',
            fourSteps ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
          )}
        >
          <StartSessionPatientStep patients={data.patients} picker={picker} />
          {variant === 'B' ? (
            <>
              <PrototypeKindStep pick={pick} />
              <PrototypeChooseStep
                programs={data.programs}
                picker={picker}
                pick={pick}
              />
            </>
          ) : variant === 'C' ? (
            <PrototypeWhatStepMixed
              programs={data.programs}
              picker={picker}
              pick={pick}
            />
          ) : (
            <PrototypeWhatStepTabs
              programs={data.programs}
              picker={picker}
              pick={pick}
            />
          )}
          <StartSessionHeadsetStep
            number={fourSteps ? 4 : 3}
            devices={data.devices}
            presenceById={data.presenceById}
            picker={picker}
          />
        </div>
      )}

      <PrototypeLaunchBar pick={pick} />
      <PrototypeSwitcher variants={PROTOTYPE_VARIANTS} current={variant} />
    </section>
  )
}

export default PrototypeStartSessionCard
