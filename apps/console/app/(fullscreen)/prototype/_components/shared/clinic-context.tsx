// PROTOTYPE: throwaway. Lives in the layout, so running sessions survive a
// visit to a profile.
'use client'

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { useClinic, type Clinic } from './use-clinic'

const ClinicContext = createContext<Clinic | null>(null)

const never = () => () => {}

export const ClinicProvider = ({ children }: { children: ReactNode }) => {
  const clinic = useClinic()
  // Data can be there before the page hydrates, which the server's HTML can't
  // know, so nothing is drawn on the server.
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false,
  )
  return (
    <ClinicContext.Provider value={clinic}>
      {inBrowser ? children : null}
    </ClinicContext.Provider>
  )
}

export const useClinicContext = (): Clinic => {
  const clinic = useContext(ClinicContext)
  if (!clinic) throw new Error('useClinicContext needs ClinicProvider')
  return clinic
}
