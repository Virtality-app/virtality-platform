// PROTOTYPE: throwaway, do not merge.
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { DeviceContextProvider } from '@/context/device-context'
import { ClinicProvider } from './_components/shared/clinic-context'
import { isPrototypeOpen } from './_components/is-open'

export default async function PrototypeLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Asked on every request: a cached build of a preview can be reused for
  // staging or production, where this must stay closed.
  await connection()
  if (!isPrototypeOpen(process.env)) notFound()
  return (
    <DeviceContextProvider>
      <ClinicProvider>{children}</ClinicProvider>
    </DeviceContextProvider>
  )
}
