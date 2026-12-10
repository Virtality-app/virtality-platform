'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Variant B, step 2: pick the kind of session first,
// as two large tiles. The list of programs or games is its own step after it.

import { Gamepad2, ListChecks } from 'lucide-react'
import StartSessionStep from '../start-session-step'
import StartSessionOption from '../start-session-option'
import type { PrototypeActivity } from './prototype-games-data'
import type { PrototypeGamePick } from './use-prototype-game-pick'

const KINDS: {
  key: PrototypeActivity
  label: string
  hint: string
  icon: typeof Gamepad2
}[] = [
  {
    key: 'program',
    label: 'Exercise program',
    hint: 'Sets and reps, guided by the Coach',
    icon: ListChecks,
  },
  {
    key: 'game',
    label: 'Game',
    hint: 'Scored activity, the patient plays in runs',
    icon: Gamepad2,
  },
]

const PrototypeKindStep = ({ pick }: { pick: PrototypeGamePick }) => (
  <StartSessionStep number={2} label='Kind' done={pick.activity !== null}>
    {KINDS.map(({ key, label, hint, icon: Icon }) => (
      <StartSessionOption
        key={key}
        selected={pick.activity === key}
        onSelect={() => pick.setActivity(key)}
        className='py-4'
      >
        <span className='bg-muted grid size-9 shrink-0 place-items-center rounded-md'>
          <Icon className='size-4' />
        </span>
        <div className='min-w-0 flex-1'>
          <div className='font-medium'>{label}</div>
          <small className='text-muted-foreground block text-xs'>{hint}</small>
        </div>
        {pick.lastActivity === key ? (
          <small className='text-muted-foreground text-xs'>Last time</small>
        ) : null}
      </StartSessionOption>
    ))}
  </StartSessionStep>
)

export default PrototypeKindStep
