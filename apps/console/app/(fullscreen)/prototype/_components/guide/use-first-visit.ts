// PROTOTYPE: throwaway. Shows the guide once, to people who can use the app and
// have nothing in it yet. Whether they paid only changes the first words.
import { useState } from 'react'
import { useEntitlementStanding } from '@virtality/react-query'
import type { Clinic } from '../shared/use-clinic'
import type { Audience } from './types'

const SEEN = 'prototype:guide-seen'

export function useFirstVisit(clinic: Clinic): {
  audience: Audience | null
  markSeen: () => void
} {
  const [seen, setSeen] = useState(() => localStorage.getItem(SEEN) === '1')
  const { data: standing } = useEntitlementStanding()
  const empty =
    !clinic.isLoading &&
    clinic.people.length === 0 &&
    clinic.history.length === 0

  return {
    audience:
      seen || !empty || !standing?.canLaunchVr
        ? null
        : standing.hadPaidBilling
          ? 'paid'
          : 'trial',
    markSeen: () => {
      localStorage.setItem(SEEN, '1')
      setSeen(true)
    },
  }
}
