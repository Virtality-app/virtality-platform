// PROTOTYPE: throwaway. Which sessions the page talks about.
import { useState } from 'react'
import { endOfDay, startOfDay, subDays } from 'date-fns'
import { filterSessionsByDateRange } from '@/lib/session-date-range'
import type { ExtendedPatientSession } from '@/types/models'

export type RangeChoice = '30' | '90' | 'all' | 'dates'

const daysBack = (days: number) => ({
  startDate: startOfDay(subDays(new Date(), days - 1)),
  endDate: endOfDay(new Date()),
})

export function useSessionRange(sessions: ExtendedPatientSession[]) {
  const [picked, setPicked] = useState<RangeChoice | null>(null)
  const [dates, setDates] = useState(() => daysBack(90))
  const recent = filterSessionsByDateRange(sessions, daysBack(90))
  // Never opens on an empty page when there is history further back.
  const choice = picked ?? (recent.length ? '90' : 'all')

  return {
    choice,
    dates,
    setDates,
    pick: setPicked,
    inRange:
      choice === 'all'
        ? sessions
        : choice === '90'
          ? recent
          : filterSessionsByDateRange(
              sessions,
              choice === '30' ? daysBack(30) : dates,
            ),
  }
}

export type SessionRange = ReturnType<typeof useSessionRange>
