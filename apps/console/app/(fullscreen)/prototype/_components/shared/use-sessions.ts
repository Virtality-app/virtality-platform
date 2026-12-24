// PROTOTYPE: throwaway. Headsets and running sessions, in memory only.
import { useEffect, useState } from 'react'
import { act, tick } from './session-clock'
import type { Activity, Headset, Person, Session, SessionAction } from './types'

export type BaseHeadset = Omit<Headset, 'session'>

export function useSessions(base: BaseHeadset[]) {
  const [sessions, setSessions] = useState<Session[]>([])
  const [switched, setSwitched] = useState<Record<string, boolean>>({})

  const headsets: Headset[] = base.map((h) => ({
    ...h,
    online: switched[h.id] ?? h.online,
    session: sessions.find((s) => s.headsetId === h.id) ?? null,
  }))
  const onlineIds = headsets
    .filter((h) => h.online)
    .map((h) => h.id)
    .join()

  useEffect(() => {
    const ids = onlineIds.split(',')
    const timer = setInterval(
      () =>
        setSessions((all) =>
          all.length ? all.map((s) => tick(s, ids.includes(s.headsetId))) : all,
        ),
      1000,
    )
    return () => clearInterval(timer)
  }, [onlineIds])

  const free = headsets.filter((h) => !h.session)
  return {
    sessions,
    headsets,
    /** On first, else any free one. Null when all are in use. */
    freeHeadset: free.find((h) => h.online) ?? free[0] ?? null,
    toggleHeadset: (id: string) =>
      setSwitched((all) => ({
        ...all,
        [id]: !headsets.find((h) => h.id === id)?.online,
      })),
    start: (patient: Person, activity: Activity, headset: Headset) => {
      if (headset.session) return null
      const id = `${headset.id}-${Date.now()}`
      setSessions((all) => [
        ...all,
        {
          id,
          patient,
          activity,
          headsetId: headset.id,
          headsetName: headset.name,
          phase: activity.ready ? 'waiting' : 'download',
          elapsed: 0,
          stepIndex: 0,
          stepElapsed: 0,
          download: 0,
        },
      ])
      return id
    },
    act: (id: string, action: SessionAction) =>
      setSessions((all) =>
        action === 'cancel'
          ? all.filter((s) => s.id !== id)
          : all.map((s) => (s.id === id ? act(s, action) : s)),
      ),
    remove: (id: string) =>
      setSessions((all) => all.filter((s) => s.id !== id)),
  }
}
