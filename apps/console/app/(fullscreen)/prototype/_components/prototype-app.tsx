// PROTOTYPE: throwaway, do not merge. See ../page.tsx.
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Skeleton } from '@virtality/ui/components/skeleton'
import useIsAuthed from '@/hooks/use-is-authed'
import Guide from './guide/guide'
import type { Audience } from './guide/types'
import { useFirstVisit } from './guide/use-first-visit'
import PrototypeBar from './shared/prototype-bar'
import { useClinicContext } from './shared/clinic-context'
import Sentence from './v1-sentence/sentence'

const PrototypeApp = ({
  patientId,
  sessionId,
  guideAgain,
}: {
  patientId?: string
  sessionId?: string
  /** Asked for from the account menu. */
  guideAgain?: boolean
}) => {
  const clinic = useClinicContext()
  const router = useRouter()
  const firstVisit = useFirstVisit(clinic)
  const name = useIsAuthed().data?.user.name?.trim().split(/\s+/)[0]
  const [taps, setTaps] = useState({ count: 0, over: false })
  const [visit, setVisit] = useState<{ audience: Audience; id: number }>()
  const audience =
    visit?.audience ?? (guideAgain ? 'again' : firstVisit.audience)

  // Counts taps up to the start of a session, then again for the next one.
  const busy = clinic.sessions.length > 0
  const countTap = () =>
    setTaps((t) =>
      busy
        ? { ...t, over: true }
        : { count: t.over ? 1 : t.count + 1, over: false },
    )
  const bar = (active: typeof clinic) => (
    <PrototypeBar
      taps={taps.count}
      clinic={active}
      onVisit={(next) => setVisit({ audience: next, id: Date.now() })}
    />
  )

  if (audience) {
    return (
      <Guide
        key={visit?.id ?? audience}
        audience={audience}
        name={name}
        clinic={clinic}
        bar={bar}
        onClose={() => {
          setVisit(undefined)
          firstVisit.markSeen()
          if (guideAgain) router.replace('/prototype')
        }}
      />
    )
  }
  return (
    <>
      <main
        className='bg-background flex min-h-svh flex-col pb-16'
        onClickCapture={countTap}
        onKeyDownCapture={(event) => {
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement)
            countTap()
        }}
      >
        {clinic.isLoading ? (
          <Skeleton className='m-10 h-96 rounded-xl' />
        ) : (
          <Sentence
            clinic={clinic}
            startWith={patientId}
            openSession={sessionId}
          />
        )}
      </main>
      {bar(clinic)}
    </>
  )
}

export default PrototypeApp
