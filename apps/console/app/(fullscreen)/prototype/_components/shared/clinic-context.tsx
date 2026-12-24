// PROTOTYPE: throwaway. Lives in the layout, so running sessions survive a
// visit to a profile.
'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { useClinic, type Clinic } from './use-clinic'

const ClinicContext = createContext<Clinic | null>(null)

export const ClinicProvider = ({ children }: { children: ReactNode }) => (
  <ClinicContext.Provider value={useClinic()}>
    {children}
  </ClinicContext.Provider>
)

export const useClinicContext = (): Clinic => {
  const clinic = useContext(ClinicContext)
  if (!clinic) throw new Error('useClinicContext needs ClinicProvider')
  return clinic
}
