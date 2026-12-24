// PROTOTYPE: throwaway. The whole clinic in one place: real patients, history
// and activities (read-only), pretend headsets and sessions.
'use client'

import { useMemo, useState } from 'react'
import { differenceInYears, subDays } from 'date-fns'
import { usePatients, useRecentPatientSessions } from '@virtality/react-query'
import { useDeviceContext } from '@/context/device-context'
import type { Activity, HistoryRow, Person } from './types'
import { useCatalog } from './use-catalog'
import { useSessions, type BaseHeadset } from './use-sessions'

const EXAMPLES: BaseHeadset[] = [2, 3].map((n) => ({
  id: `example-${n}`,
  name: `Example headset ${n}`,
  online: false,
  example: true,
}))

export function useClinic() {
  const [since] = useState(() => subDays(new Date(), 120))
  const patients = usePatients({ orderBy: { updatedAt: 'desc' } })
  const recent = useRecentPatientSessions({ since })
  const { devices, isLoading: devicesLoading } = useDeviceContext()
  const { byKind, isLoading: catalogLoading } = useCatalog()
  const [added, setAdded] = useState<Person[]>([])
  const [finished, setFinished] = useState<HistoryRow[]>([])

  const sessions = useSessions([
    ...devices
      .filter(({ data }) => data.deviceId)
      .map(({ data }) => ({
        id: data.id,
        name: data.name,
        online: false,
        example: false,
      })),
    ...EXAMPLES,
  ])

  const history = useMemo(() => {
    const saved = (recent.data ?? []).map((row): HistoryRow => {
      const kind =
        row.kind === 'GAME'
          ? 'game'
          : row.kind === 'IMMERSIVE_VIDEO'
            ? 'video'
            : 'exercise'
      const activity = byKind[kind].find((a) =>
        kind === 'game'
          ? a.id === row.sessionGame?.gameId
          : kind === 'video'
            ? a.title === row.sessionImmersiveVideo?.videoTitle
            : a.id === row.sourceReusableProgramId,
      )
      return {
        id: row.id,
        patientId: row.patientId,
        at: new Date(row.createdAt),
        kind,
        activity,
        title:
          activity?.title ??
          row.sourceProgramName ??
          row.sessionImmersiveVideo?.videoTitle ??
          row.sessionGame?.gameTitle ??
          'Exercises without a saved program',
      }
    })
    return [...finished, ...saved]
  }, [recent.data, byKind, finished])

  const people = useMemo(() => {
    const seen = [...new Set(history.map((h) => h.patientId))]
    const rank = (id: string) => (seen.includes(id) ? seen.indexOf(id) : 1e6)
    const saved = (patients.data ?? []).map((p): Person => {
      const born = p.dob ? new Date(p.dob) : null
      return {
        id: p.id,
        name: p.name,
        image: p.image,
        facts: [
          born && !Number.isNaN(born.getTime())
            ? `${differenceInYears(since, born)} years old`
            : '',
          p.occupation ?? '',
          p.phone ?? '',
          p.email ?? '',
        ].filter(Boolean),
      }
    })
    return [...added, ...saved].sort((a, b) => rank(a.id) - rank(b.id))
  }, [patients.data, added, history, since])

  return {
    ...sessions,
    isLoading:
      patients.isPending ||
      recent.isPending ||
      devicesLoading ||
      catalogLoading,
    people,
    byKind,
    history,
    finished,
    historyOf: (id: string) => history.filter((h) => h.patientId === id),
    /** What Start is pre-filled with: last time's, else the first program. */
    suggest: (id: string | undefined): Activity | undefined =>
      history.find((h) => h.patientId === id && h.activity)?.activity ??
      byKind.exercise[0] ??
      byKind.video[0] ??
      byKind.game[0],
    addPerson: (name: string) => {
      const person = { id: `new-${Date.now()}`, name, image: null, facts: [] }
      setAdded((all) => [person, ...all])
      return person as Person
    },
    /** Saves the finished session to the patient's history. */
    finish: (id: string, note: string) => {
      const done = sessions.sessions.find((s) => s.id === id)
      sessions.remove(id)
      if (!done) return
      setFinished((all) => [
        {
          id,
          patientId: done.patient.id,
          at: new Date(),
          title: done.activity.title,
          kind: done.activity.kind,
          activity: done.activity,
          note,
        },
        ...all,
      ])
    },
  }
}

export type Clinic = ReturnType<typeof useClinic>
