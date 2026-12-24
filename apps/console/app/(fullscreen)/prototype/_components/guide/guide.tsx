// PROTOTYPE: throwaway. The first visit: a thank-you or a welcome that turns
// into one practice session on the real screens.
'use client'

import { useState, type ReactNode } from 'react'
import type { Clinic } from '../shared/use-clinic'
import Sentence from '../v1-sentence/sentence'
import GuideEnd from './guide-end'
import GuideHello from './guide-hello'
import GuideLock from './guide-lock'
import GuidePointer from './guide-pointer'
import GuideSteps from './guide-steps'
import GuideStroke from './guide-stroke'
import { nextHint } from './next-hint'
import type { Audience, Slot } from './types'
import { usePractice } from './use-practice'

const Guide = ({
  audience,
  name,
  clinic,
  bar,
  onClose,
}: {
  audience: Audience
  name?: string
  /** The real one, for its videos and games. */
  clinic: Clinic
  /** The prototype bar, working on the practice headset. */
  bar: (clinic: Clinic) => ReactNode
  onClose: () => void
}) => {
  const [stage, setStage] = useState<'hello' | 'practice' | 'end'>('hello')
  const [slot, setSlot] = useState<Slot | null>(null)
  const [picked, setPicked] = useState<Slot[]>([])
  const [nudge, setNudge] = useState({ target: '', count: 0 })
  const practice = usePractice(clinic)
  const hint = nextHint({
    slot,
    picked,
    session: practice.sessions[0],
    casting: practice.casting,
  })
  const target = hint?.target ?? ''

  if (stage !== 'practice')
    return (
      <>
        {stage === 'hello' ? (
          <GuideHello
            audience={audience}
            name={name}
            onStart={() => setStage('practice')}
            onClose={onClose}
          />
        ) : (
          <GuideEnd paired={!clinic.headsets[0].example} onClose={onClose} />
        )}
        <GuideStroke key={stage} />
        {bar(practice)}
      </>
    )

  return (
    <>
      <GuideLock
        hint={hint}
        onNudge={() =>
          setNudge((n) => ({
            target,
            count: n.target === target ? n.count + 1 : 1,
          }))
        }
      >
        <Sentence
          clinic={{
            ...practice,
            finish: (id, note) => {
              practice.finish(id, note)
              setStage('end')
            },
          }}
          onEvent={(event) => {
            setSlot(event.slot)
            const { picked: now } = event
            if (now) setPicked((all) => [...all, now])
          }}
        />
      </GuideLock>
      {hint ? (
        <GuidePointer
          hint={hint}
          nudges={nudge.target === target ? nudge.count : 0}
        />
      ) : null}
      {/* Waiting for the headset belongs to Start. */}
      <GuideSteps step={hint?.step ?? 3} onSkip={onClose} />
      {bar(practice)}
    </>
  )
}

export default Guide
