// PROTOTYPE: throwaway. The period at a glance, then every session, newest
// first. Each one opens to all its numbers.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { usePatientSessions } from '@virtality/react-query'
import { Button } from '@virtality/ui/components/button'
import { Skeleton } from '@virtality/ui/components/skeleton'
import { buildSessionListRows } from '@/lib/session-list-row'
import { useClinicContext } from '../shared/clinic-context'
import Section from '../shared/section'
import PatientProgress from './patient-progress'
import PretendSessionRow from './pretend-session-row'
import RangePicker from './range-picker'
import SessionRow from './session-row'
import { useSessionRange } from './use-session-range'

const FIRST = 6

const PatientSessions = ({ patientId }: { patientId: string }) => {
  const clinic = useClinicContext()
  const { data, isPending } = usePatientSessions({
    input: { patientId, statuses: ['COMPLETED', 'INTERRUPTED'] },
  })
  const sessions = data ?? []
  const range = useSessionRange(sessions)
  const [openId, setOpenId] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  // Built from the whole history, so "than the time before" stays true.
  const ids = new Set(range.inRange.map((s) => s.id))
  const rows = buildSessionListRows(sessions).filter((row) => ids.has(row.id))
  const newest = rows.toReversed()
  const pretend = clinic.finished.filter((h) => h.patientId === patientId)

  if (isPending) return <Skeleton className='h-96' />
  return (
    <div className='flex min-w-0 flex-col gap-8'>
      {sessions.length ? (
        <>
          <RangePicker range={range} sessions={sessions} />
          {rows.length ? <PatientProgress rows={rows} /> : null}
        </>
      ) : null}
      <div>
        <Section title='Sessions'>
          {pretend.map((row) => (
            <PretendSessionRow key={row.id} row={row} />
          ))}
          {newest.slice(0, all ? undefined : FIRST).map((row) => (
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
              {sessions.length
                ? 'No sessions in this period.'
                : 'Nothing yet. After the first session you’ll see here what they did, how far they moved and what you noted.'}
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
    </div>
  )
}

export default PatientSessions
