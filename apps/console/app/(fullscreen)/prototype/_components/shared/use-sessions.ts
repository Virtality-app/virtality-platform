// PROTOTYPE: throwaway. The headset, the room and running sessions, in memory
// only.
import { useEffect, useState } from 'react'
import { act, tick } from './session-clock'
import type { Activity, Headset, Person, Session, SessionAction } from './types'

export type BaseHeadset = Omit<Headset, 'session'>

export function useSessions(base: BaseHeadset[]) {
  // Together, because finishing a scan changes both.
  const [{ sessions, roomScanned }, setWorld] = useState({
    sessions: [] as Session[],
    roomScanned: true,
  })
  const [switched, setSwitched] = useState<Record<string, boolean>>({})
  // Kept from one session to the next: who always casts taps it once.
  const [casting, setCasting] = useState(false)

  const setSessions = (change: (all: Session[]) => Session[]) =>
    setWorld((w) => ({ ...w, sessions: change(w.sessions) }))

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
        setWorld((w) => {
          if (!w.sessions.length) return w
          const next = w.sessions.map((s) => tick(s, ids.includes(s.headsetId)))
          const justScanned = next.some(
            (s, i) =>
              s.phase === 'scanned' && w.sessions[i]?.phase !== 'scanned',
          )
          return {
            sessions: next,
            roomScanned: w.roomScanned || justScanned,
          }
        }),
      1000,
    )
    return () => clearInterval(timer)
  }, [onlineIds])

  const free = headsets.filter((h) => !h.session)
  return {
    sessions,
    headsets,
    roomScanned,
    casting,
    toggleCasting: () => setCasting((on) => !on),
    /** On first, else any free one. Null when all are in use. */
    freeHeadset: free.find((h) => h.online) ?? free[0] ?? null,
    toggleHeadset: (id: string) =>
      setSwitched((all) => ({
        ...all,
        [id]: !headsets.find((h) => h.id === id)?.online,
      })),
    toggleRoom: () => setWorld((w) => ({ ...w, roomScanned: !w.roomScanned })),
    /** The scan is closed in the headset before it is finished. */
    closeScan: () =>
      setSessions((all) =>
        all.map((s) => (s.phase === 'scan' ? { ...s, phase: 'scan-lost' } : s)),
      ),
    start: (
      patient: Person,
      activity: Activity,
      headset: Headset,
      scanAgain = false,
    ) => {
      if (headset.session) return null
      const id = `${headset.id}-${Date.now()}`
      const scan = activity.needsRoomScan && (scanAgain || !roomScanned)
      setSessions((all) => [
        ...all,
        {
          id,
          patient,
          activity,
          headsetId: headset.id,
          headsetName: headset.name,
          phase: scan ? 'scan' : activity.ready ? 'waiting' : 'download',
          elapsed: 0,
          stepIndex: 0,
          stepElapsed: 0,
          download: 0,
          scan: 0,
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
