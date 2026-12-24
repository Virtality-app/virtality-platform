// PROTOTYPE: throwaway. The history as a list you read, newest first.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { usePatientSessions } from '@virtality/react-query'
import { Button } from '@virtality/ui/components/button'
import { Skeleton } from '@virtality/ui/components/skeleton'
import { buildSessionListRows } from '@/lib/session-list-row'
import { useClinicContext } from '../shared/clinic-context'
import Section from '../shared/section'
import PretendSessionRow from './pretend-session-row'
import SessionRow from './session-row'

const FIRST = 6

const PatientSessions = ({ patientId }: { patientId: string }) => {
  const clinic = useClinicContext()
  const { data, isPending } = usePatientSessions({
    input: { patientId, statuses: ['COMPLETED', 'INTERRUPTED'] },
  })
  const [openId, setOpenId] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const rows = buildSessionListRows(data ?? []).reverse()
  const pretend = clinic.finished.filter((h) => h.patientId === patientId)

  if (isPending) return <Skeleton className='h-96' />
  return (
    <div className='min-w-0'>
      <Section title='Sessions'>
        {pretend.map((row) => (
          <PretendSessionRow key={row.id} row={row} />
        ))}
        {rows.slice(0, all ? undefined : FIRST).map((row) => (
          <SessionRow
            key={row.id}
            row={row}
            patientId={patientId}
            open={openId === row.id}
            onToggle={() => setOpenId(openId === row.id ? null : row.id)}
          />
        ))}
        {rows.length + pretend.length === 0 ? (
          <p className='text-muted-foreground px-2 py-6'>
            Nothing yet. After the first session you’ll see here what they did
            and what you noted.
          </p>
        ) : null}
      </Section>
      {!all && rows.length > FIRST ? (
        <Button
          variant='ghost'
          className='mt-2 h-11 px-2 text-base'
          onClick={() => setAll(true)}
        >
          Show all {rows.length}
        </Button>
      ) : null}
    </div>
  )
}

export default PatientSessions
