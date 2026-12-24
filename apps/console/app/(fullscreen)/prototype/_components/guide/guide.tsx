// PROTOTYPE: throwaway. The first visit: a thank-you or a welcome that turns
// into one practice session on the real screens.
'use client'

import { useState, type ReactNode } from 'react'
import type { Clinic } from '../shared/use-clinic'
import Sentence from '../v1-sentence/sentence'
import GuideEnd from './guide-end'
import GuideHello from './guide-hello'
import { cn } from '@/lib/utils'
import { focusOn } from './focus'
import GuideLine from './guide-line'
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
  const [watching, setWatching] = useState(false)
  const [picked, setPicked] = useState<Slot[]>([])
  const practice = usePractice(clinic)
  const hint = nextHint({
    slot,
    picked,
    session: practice.sessions[0],
    casting: practice.casting,
    watching,
  })

  return (
    <>
      {stage === 'hello' ? (
        <GuideHello
          audience={audience}
          name={name}
          onStart={() => setStage('practice')}
          onClose={onClose}
        />
      ) : stage === 'end' ? (
        <GuideEnd paired={!clinic.headsets[0].example} onClose={onClose} />
      ) : (
        <>
          <GuideLine hint={hint} onSkip={onClose} />
          <main
            className={cn(
              'bg-background flex min-h-svh flex-col pt-24 pb-16 [&_[data-sentence]]:transition-colors [&_[data-sentence]]:duration-300 [&_button]:transition-[color,opacity,background-color] [&_button]:duration-300',
              focusOn(hint.target),
            )}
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
                if (event.slot !== undefined) setSlot(event.slot)
                if (event.watching !== undefined) setWatching(event.watching)
                const { picked: now } = event
                if (now) setPicked((all) => [...all, now])
              }}
            />
          </main>
        </>
      )}
      <GuideStroke target={stage === 'practice' ? hint.target : 'guide-mark'} />
      {bar(practice)}
    </>
  )
}

export default Guide
