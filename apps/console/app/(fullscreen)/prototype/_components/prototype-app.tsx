// PROTOTYPE: throwaway, do not merge. See ../page.tsx.
'use client'

import { useState } from 'react'
import { Skeleton } from '@virtality/ui/components/skeleton'
import PrototypeBar from './shared/prototype-bar'
import { useClinicContext } from './shared/clinic-context'
import Sentence from './v1-sentence/sentence'

const PrototypeApp = ({
  patientId,
  sessionId,
}: {
  patientId?: string
  sessionId?: string
}) => {
  const clinic = useClinicContext()
  const [taps, setTaps] = useState({ count: 0, over: false })

  // Counts taps up to the start of a session, then again for the next one.
  const busy = clinic.sessions.length > 0
  const countTap = () =>
    setTaps((t) =>
      busy
        ? { ...t, over: true }
        : { count: t.over ? 1 : t.count + 1, over: false },
    )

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
      <PrototypeBar taps={taps.count} clinic={clinic} />
    </>
  )
}

export default PrototypeApp
