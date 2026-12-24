// PROTOTYPE: throwaway, do not merge.
import { notFound } from 'next/navigation'
import { DeviceContextProvider } from '@/context/device-context'
import { ClinicProvider } from './_components/shared/clinic-context'

export default function PrototypeLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  if (process.env.NODE_ENV === 'production') notFound()
  return (
    <DeviceContextProvider>
      <ClinicProvider>{children}</ClinicProvider>
    </DeviceContextProvider>
  )
}
