// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
// Prototype controls. Never part of the design being judged.
import { RectangleGoggles, ScanLine } from 'lucide-react'
import FirstVisitMenu from '../guide/first-visit-menu'
import type { Audience } from '../guide/types'
import BarSwitch from './bar-switch'
import type { Clinic } from './use-clinic'

const PrototypeBar = ({
  taps,
  clinic,
  onVisit,
}: {
  taps: number
  clinic: Clinic
  onVisit: (audience: Audience) => void
}) => {
  const headset = clinic.headsets[0]
  const scanning =
    headset.online && clinic.sessions.some((s) => s.phase === 'scan')

  return (
    <div
      data-testid='prototype-bar'
      className='fixed bottom-3 left-1/2 z-50 flex max-w-[96vw] -translate-x-1/2 items-center gap-2 rounded-full bg-zinc-900 px-2 py-2 text-sm whitespace-nowrap text-white shadow-lg dark:border dark:border-zinc-700'
    >
      <span className='px-2 text-xs tabular-nums'>
        {taps} {taps === 1 ? 'tap' : 'taps'}
      </span>
      <BarSwitch
        on={headset.online}
        title={`Pretend the headset is ${headset.online ? 'off' : 'on'}`}
        onToggle={() => clinic.toggleHeadset(headset.id)}
      >
        <RectangleGoggles aria-hidden />
        {headset.online ? 'Headset on' : 'Headset off'}
      </BarSwitch>
      <BarSwitch
        on={clinic.roomScanned}
        title={
          clinic.roomScanned
            ? 'Pretend the room was never scanned'
            : 'Pretend the room is already scanned'
        }
        onToggle={clinic.toggleRoom}
      >
        <ScanLine aria-hidden />
        {clinic.roomScanned ? 'Room scanned' : 'Room not scanned'}
      </BarSwitch>
      {scanning ? (
        <BarSwitch
          on={false}
          title='Pretend the scan was closed before it was finished'
          onToggle={clinic.closeScan}
        >
          Close the scan early
        </BarSwitch>
      ) : null}
      <FirstVisitMenu onPick={onVisit} />
    </div>
  )
}

export default PrototypeBar
